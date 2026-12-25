import { randomBytes } from "node:crypto";
import { and, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import {
  orders,
  orderItems,
  orderStatusHistory,
  paymentTransactions,
  products,
  productVariants,
  vouchers,
} from "@/db/schema";
import { summarizePerishableCart } from "@/lib/cart-utils";
import { deductStockFefo, restoreStockBatches } from "@/lib/inventory/fefo";
import type { BatchAllocationRecord } from "@/lib/order-service";
import { getPaymentProvider } from "@/lib/payment";
import { syncProductStockToChannels } from "@/lib/sync/stock";
import {
  COLD_PACKAGING_FEE_IDR,
  MAX_BALI_INSTANT_DISTANCE_KM,
  ORDER_RESERVATION_MINUTES,
} from "@/lib/pricing";
import { getShippingProvider } from "@/lib/shipping";
import { calculateHaversineKm } from "@/lib/shipping/biteship";
import { getSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  getAvailableDeliveryDates,
  isValidScheduledDate,
} from "@/lib/delivery-schedule";
import { getDeliveryScheduleConfig } from "@/lib/settings";
import { evaluateVoucherDiscount, normalizeVoucherCode } from "@/lib/vouchers";
import {
  getProductWholesaleTiers,
  resolveTieredUnitPrice,
} from "@/lib/wholesale";

const checkoutSchema = z.object({
  customerName: z.string().min(2, "Nama penerima wajib diisi").max(191),
  customerPhone: z.string().min(8, "Nomor WhatsApp/HP tidak valid").max(32),
  customerEmail: z.string().email().optional().or(z.literal("")),
  shippingSegment: z.enum(["local_instant", "domestic_perishable"]),
  address: z.string().min(5, "Alamat lengkap wajib diisi"),
  district: z.string().max(120).optional(),
  city: z.string().min(2, "Kota wajib diisi").max(120),
  province: z.string().min(2, "Provinsi wajib diisi").max(120),
  postalCode: z.string().min(5, "Kode pos minimal 5 digit").max(16),
  lat: z.number().optional(),
  lng: z.number().optional(),
  courierCode: z.string().min(1, "Pilih kurir pengiriman"),
  courierService: z.string().min(1, "Pilih layanan pengiriman"),
  scheduledDeliveryDate: z.string().max(16).optional(),
  voucherCode: z.string().max(48).optional(),
  notes: z.string().max(500).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().nullable().optional(),
        quantity: z.number().int().min(1),
      }),
    )
    .min(1)
    .max(50),
});

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = randomBytes(2).toString("hex").toUpperCase();
  return `TF-${datePart}-${rand}`;
}

export async function POST(request: NextRequest) {
  const rl = checkRateLimit(`checkout:${getClientIp(request)}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan checkout. Coba lagi sebentar." },
      { status: 429 },
    );
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      {
        error:
          "Database MySQL belum dikonfigurasi. Isi DATABASE_URL dan jalankan migrasi terlebih dahulu.",
      },
      { status: 503 },
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data checkout tidak valid" },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const db = getDb();
  const session = await getSession();

  const productIds = Array.from(new Set(data.items.map((i) => i.productId)));
  const [prodRows, varRows] = await Promise.all([
    db.select().from(products).where(inArray(products.id, productIds)),
    db
      .select()
      .from(productVariants)
      .where(inArray(productVariants.productId, productIds)),
  ]);

  const prodMap = new Map(prodRows.map((p) => [p.id, p]));
  const varMap = new Map(varRows.map((v) => [v.id, v]));

  const summaryInputs = [];
  const rateItems = [];
  const resolvedItems: Array<{
    productId: string;
    variantId: string | null;
    sku: string;
    productName: string;
    variantName: string | null;
    quantity: number;
    unitPriceIdr: number;
    weightGrams: number;
  }> = [];

  for (const reqItem of data.items) {
    const product = prodMap.get(reqItem.productId);
    if (!product || product.status !== "active") {
      return NextResponse.json(
        { error: "Ada produk yang sudah tidak tersedia." },
        { status: 400 },
      );
    }

    if (!product.allowedCourierSegments.includes(data.shippingSegment)) {
      return NextResponse.json(
        {
          error: `Produk "${product.name}" tidak mendukung pengiriman ${data.shippingSegment}.`,
        },
        { status: 400 },
      );
    }

    const variantsForProduct = varRows.filter((v) => v.productId === product.id);
    if (variantsForProduct.length > 0 && !reqItem.variantId) {
      return NextResponse.json(
        { error: `Pilih varian untuk produk "${product.name}".` },
        { status: 400 },
      );
    }

    const variant = reqItem.variantId ? varMap.get(reqItem.variantId) : undefined;
    if (reqItem.variantId && (!variant || variant.productId !== product.id)) {
      return NextResponse.json(
        { error: `Varian produk untuk "${product.name}" tidak valid.` },
        { status: 400 },
      );
    }

    const baseUnitPriceIdr = variant ? variant.priceIdr : product.basePriceIdr;
    const wholesaleTiers = getProductWholesaleTiers(product.metadata);
    const { unitPriceIdr } = resolveTieredUnitPrice(
      baseUnitPriceIdr,
      reqItem.quantity,
      wholesaleTiers,
    );
    const weightGrams = variant ? variant.weightGrams : product.weightGrams;
    const sku = variant ? variant.sku : product.sku;

    summaryInputs.push({
      priceIdr: baseUnitPriceIdr,
      wholesaleTiers,
      weightGrams,
      packagingWeightGrams: product.packagingWeightGrams,
      requiresColdPackaging: product.requiresColdPackaging,
      storageType: product.storageType,
      shelfLifeDays: product.shelfLifeDays,
      allowedCourierSegments: product.allowedCourierSegments,
      quantity: reqItem.quantity,
    });

    rateItems.push({
      name: variant ? `${product.name} (${variant.name})` : product.name,
      quantity: reqItem.quantity,
      weightGrams,
      priceIdr: unitPriceIdr,
      storageType: product.storageType,
      shelfLifeDays: product.shelfLifeDays,
    });

    resolvedItems.push({
      productId: product.id,
      variantId: variant?.id ?? null,
      sku,
      productName: product.name,
      variantName: variant?.name ?? null,
      quantity: reqItem.quantity,
      unitPriceIdr,
      weightGrams,
    });
  }

  if (data.shippingSegment === "local_instant") {
    if (data.lat === undefined || data.lng === undefined) {
      return NextResponse.json(
        { error: "Titik peta lokasi Bali wajib dipilih untuk pengiriman Instant." },
        { status: 400 },
      );
    }
    const originLat = Number(process.env.STORE_ORIGIN_LAT ?? -8.3167);
    const originLng = Number(process.env.STORE_ORIGIN_LNG ?? 115.0167);
    const distanceKm = calculateHaversineKm(originLat, originLng, data.lat, data.lng);
    if (distanceKm > MAX_BALI_INSTANT_DISTANCE_KM) {
      return NextResponse.json(
        {
          error: `Jarak lokasi (${distanceKm.toFixed(1)} km) melebihi batas pengiriman Instant.`,
        },
        { status: 400 },
      );
    }
  }

  const summary = summarizePerishableCart(summaryInputs);

  // Hitung ulang ongkos kirim di server agar tidak dapat dimanipulasi klien
  const shippingProvider = getShippingProvider();
  const rates = await shippingProvider.getRates({
    segment: data.shippingSegment,
    destinationPostalCode: data.postalCode,
    destinationLat: data.lat,
    destinationLng: data.lng,
    items: rateItems,
    packagingWeightGrams: summary.coldPackagingWeightGrams,
  });

  const chosenRate = rates.find(
    (r) =>
      r.courierCode === data.courierCode &&
      r.courierService === data.courierService,
  );

  if (!chosenRate) {
    return NextResponse.json(
      { error: "Layanan kurir yang dipilih tidak tersedia untuk alamat ini." },
      { status: 400 },
    );
  }

  const subtotalIdr = summary.subtotalIdr;
  const shippingCostIdr = chosenRate.priceIdr;
  const packagingFeeIdr = summary.hasColdItems ? COLD_PACKAGING_FEE_IDR : 0;

  const scheduleConfig = await getDeliveryScheduleConfig();
  let scheduledDeliveryDate = data.scheduledDeliveryDate?.trim() || null;
  if (
    scheduledDeliveryDate &&
    !isValidScheduledDate(scheduledDeliveryDate, new Date(), scheduleConfig)
  ) {
    return NextResponse.json(
      {
        error:
          "Tanggal pengiriman yang dipilih penuh, libur, atau melewati batas jam cutoff.",
      },
      { status: 400 },
    );
  }
  if (!scheduledDeliveryDate) {
    scheduledDeliveryDate =
      getAvailableDeliveryDates(new Date(), 1, scheduleConfig)[0]?.date ?? null;
  }
  const requestedVoucherCode = data.voucherCode?.trim()
    ? normalizeVoucherCode(data.voucherCode)
    : null;
  const orderNumber = generateOrderNumber();
  const reservedUntil = new Date(
    Date.now() + ORDER_RESERVATION_MINUTES * 60_000,
  );

  const paymentProvider = getPaymentProvider();
  let createdOrderId = "";
  let appliedVoucherCode: string | null = null;
  let discountIdr = 0;
  let totalIdr = subtotalIdr + shippingCostIdr + packagingFeeIdr;
  const allAllocations: BatchAllocationRecord[] = [];

  try {
    await db.transaction(async (tx) => {
      if (requestedVoucherCode) {
        const [voucher] = await tx
          .select()
          .from(vouchers)
          .where(eq(vouchers.code, requestedVoucherCode))
          .limit(1);

        if (!voucher) {
          throw new Error(`Kode voucher "${requestedVoucherCode}" tidak ditemukan.`);
        }

        const evalRes = evaluateVoucherDiscount(voucher, {
          subtotalIdr,
          shippingCostIdr,
        });
        if (!evalRes.valid) {
          throw new Error(evalRes.error ?? "Voucher tidak dapat diterapkan.");
        }

        const claimed = await tx
          .update(vouchers)
          .set({ usedCount: sql`${vouchers.usedCount} + 1` })
          .where(
            and(
              eq(vouchers.id, voucher.id),
              or(
                isNull(vouchers.usageLimit),
                lt(vouchers.usedCount, vouchers.usageLimit),
              ),
            ),
          );

        const affectedRows =
          typeof (claimed as unknown as { affectedRows?: number })?.affectedRows ===
          "number"
            ? (claimed as unknown as { affectedRows: number }).affectedRows
            : 1;
        if (affectedRows === 0) {
          throw new Error("Kuota pemakaian voucher baru saja habis.");
        }

        appliedVoucherCode = evalRes.code;
        discountIdr = evalRes.discountIdr;
        totalIdr = Math.max(
          0,
          subtotalIdr + shippingCostIdr + packagingFeeIdr - discountIdr,
        );
      }

      createdOrderId = crypto.randomUUID();
      const itemBatches = new Map<number, string | null>();

      for (let idx = 0; idx < resolvedItems.length; idx++) {
        const item = resolvedItems[idx];
        const allocations = await deductStockFefo(tx, {
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
        });
        for (const a of allocations) {
          allAllocations.push({
            productId: item.productId,
            batchId: a.batchId,
            batchCode: a.batchCode,
            quantity: a.quantity,
          });
        }
        itemBatches.set(idx, allocations[0]?.batchId ?? null);
      }

      await tx.insert(orders).values({
        id: createdOrderId,
        orderNumber,
        userId: session?.user.id ?? null,
        channelType: "webstore",
        customerName: data.customerName.trim(),
        customerPhone: data.customerPhone.trim(),
        customerEmail: data.customerEmail?.trim() || null,
        shippingAddress: {
          name: data.customerName.trim(),
          phone: data.customerPhone.trim(),
          address: data.address.trim(),
          district: data.district?.trim(),
          city: data.city.trim(),
          province: data.province.trim(),
          postalCode: data.postalCode.trim(),
          lat: data.lat,
          lng: data.lng,
          notes: data.notes?.trim(),
        },
        shippingSegment: data.shippingSegment,
        courierCode: chosenRate.courierCode,
        courierService: chosenRate.courierService,
        scheduledDeliveryDate,
        subtotalIdr,
        shippingCostIdr,
        packagingFeeIdr,
        voucherCode: appliedVoucherCode,
        discountIdr,
        totalIdr,
        status: "new",
        paymentStatus: "pending",
        reservedUntil,
        notes: data.notes?.trim() || null,
        metadata: {
          shippingProvider: shippingProvider.name,
          hasColdItems: summary.hasColdItems,
          coldPackagingWeightGrams: summary.coldPackagingWeightGrams,
          batchAllocations: allAllocations,
        },
      });

      await tx.insert(orderItems).values(
        resolvedItems.map((item, idx) => ({
          orderId: createdOrderId,
          productId: item.productId,
          variantId: item.variantId,
          batchId: itemBatches.get(idx) ?? null,
          sku: item.sku,
          productName: item.productName,
          variantName: item.variantName,
          quantity: item.quantity,
          unitPriceIdr: item.unitPriceIdr,
          weightGrams: item.weightGrams,
        })),
      );

      await tx.insert(orderStatusHistory).values({
        orderId: createdOrderId,
        fromStatus: null,
        toStatus: "new",
        changedBy: "system:checkout",
        reason: `Reservasi stok FEFO selama ${ORDER_RESERVATION_MINUTES} menit.`,
      });

      await tx.insert(paymentTransactions).values({
        orderId: createdOrderId,
        provider: paymentProvider.name,
        externalRef: `PENDING-${orderNumber}`,
        amountIdr: totalIdr,
        status: "pending",
      });
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Stok segar tidak mencukupi untuk menyelesaikan pesanan.",
      },
      { status: 409 },
    );
  }

  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ||
    request.nextUrl.origin
  ).replace(/\/$/, "");
  const statusUrl = `${baseUrl}/checkout/status/${orderNumber}`;

  try {
    const invoice = await paymentProvider.createInvoice({
      orderNumber,
      amountIdr: totalIdr,
      customerName: data.customerName.trim(),
      customerEmail: data.customerEmail?.trim() || null,
      customerPhone: data.customerPhone.trim(),
      items: resolvedItems.map((i) => ({
        sku: i.sku,
        name: i.variantName ? `${i.productName} (${i.variantName})` : i.productName,
        quantity: i.quantity,
        priceIdr: i.unitPriceIdr,
      })),
      shippingCostIdr,
      packagingFeeIdr,
      discountIdr,
      voucherCode: appliedVoucherCode,
      successRedirectUrl: statusUrl,
      failureRedirectUrl: statusUrl,
    });

    await db
      .update(paymentTransactions)
      .set({
        externalRef: invoice.externalRef,
        rawPayload: invoice.rawPayload ?? null,
      })
      .where(eq(paymentTransactions.orderId, createdOrderId));

    for (const pid of productIds) {
      await syncProductStockToChannels(pid).catch(() => null);
    }

    return NextResponse.json({
      orderNumber,
      totalIdr,
      discountIdr,
      voucherCode: appliedVoucherCode,
      provider: invoice.provider,
      paymentUrl: invoice.paymentUrl,
      snapToken: invoice.snapToken,
    });
  } catch (err) {
    // Kembalikan reservasi stok & kuota voucher jika gagal membuat invoice pembayaran
    await db.transaction(async (tx) => {
      if (allAllocations.length > 0) {
        await restoreStockBatches(tx, allAllocations);
      }
      if (appliedVoucherCode) {
        await tx
          .update(vouchers)
          .set({ usedCount: sql`GREATEST(0, ${vouchers.usedCount} - 1)` })
          .where(eq(vouchers.code, appliedVoucherCode));
      }
      await tx
        .update(orders)
        .set({ status: "cancelled", paymentStatus: "failed", reservedUntil: null })
        .where(eq(orders.id, createdOrderId));
    });

    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal membuat tautan pembayaran.",
      },
      { status: 502 },
    );
  }
}
