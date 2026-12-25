"use server";

import { randomBytes } from "node:crypto";
import { eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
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
import { assertAdminSession } from "@/lib/admin-auth";
import { summarizePerishableCart } from "@/lib/cart-utils";
import { deductStockFefo, restoreStockBatches } from "@/lib/inventory/fefo";
import { sendCustomerOrderEmail } from "@/lib/notifications/email";
import { sendWhatsAppOrderUpdate } from "@/lib/notifications/whatsapp";
import type { BatchAllocationRecord } from "@/lib/order-service";
import { getShippingProvider } from "@/lib/shipping";
import { syncProductStockToChannels } from "@/lib/sync/stock";

const updateStatusSchema = z.object({
  orderId: z.string().min(1),
  status: z.enum([
    "new",
    "confirmed",
    "packed",
    "shipped",
    "delivered",
    "cancelled",
    "returned",
  ]),
  courierCode: z.string().max(64).optional(),
  trackingNumber: z.string().max(120).optional(),
  reason: z.string().max(300).optional(),
});

export async function updateOrderStatusAction(
  input: z.infer<typeof updateStatusSchema>,
) {
  const session = await assertAdminSession();
  const parsed = updateStatusSchema.parse(input);
  const db = getDb();

  let targetOrder: typeof orders.$inferSelect | undefined;
  let touchedProductIds: string[] = [];

  await db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, parsed.orderId))
      .limit(1);

    if (!order) {
      throw new Error("Order tidak ditemukan.");
    }

    if (order.status === "cancelled" && parsed.status !== "cancelled") {
      throw new Error(
        "Order yang sudah dibatalkan tidak dapat diaktifkan kembali. Buat order baru agar alokasi stok akurat.",
      );
    }

    if (order.status === "delivered" && parsed.status === "cancelled") {
      throw new Error(
        "Order yang sudah selesai diterima tidak dapat dibatalkan; gunakan status Dikembalikan (Returned).",
      );
    }

    targetOrder = order;
    const canRestore =
      parsed.status === "cancelled" &&
      ["new", "confirmed", "packed"].includes(order.status);

    if (canRestore) {
      const metadata = (order.metadata ?? {}) as {
        batchAllocations?: BatchAllocationRecord[];
      };
      const allocations = metadata.batchAllocations ?? [];
      if (allocations.length > 0) {
        await restoreStockBatches(tx, allocations);
        touchedProductIds = Array.from(
          new Set(allocations.map((a) => a.productId)),
        );
      }
      if (order.voucherCode && order.paymentStatus === "pending") {
        await tx
          .update(vouchers)
          .set({ usedCount: sql`GREATEST(0, ${vouchers.usedCount} - 1)` })
          .where(eq(vouchers.code, order.voucherCode));
      }
    }

    await tx
      .update(orders)
      .set({
        status: parsed.status,
        courierCode: parsed.courierCode?.trim() || order.courierCode,
        trackingNumber: parsed.trackingNumber?.trim() || order.trackingNumber,
        reservedUntil: parsed.status === "cancelled" ? null : order.reservedUntil,
      })
      .where(eq(orders.id, order.id));

    await tx.insert(orderStatusHistory).values({
      orderId: order.id,
      fromStatus: order.status,
      toStatus: parsed.status,
      changedBy: `admin:${session.user.email}`,
      reason: parsed.reason || `Status diubah menjadi ${parsed.status}`,
    });
  });

  for (const productId of touchedProductIds) {
    await syncProductStockToChannels(productId);
  }

  if (
    targetOrder &&
    ["packed", "shipped", "delivered"].includes(parsed.status)
  ) {
    const trackingNo =
      parsed.trackingNumber?.trim() || targetOrder.trackingNumber;
    const statusLabelMap: Record<string, string> = {
      packed: "Sedang Dikemas dengan Cold-Pack",
      shipped: "Pesanan Sedang Dikirim Kurir",
      delivered: "Pesanan Telah Diterima",
    };

    await Promise.all([
      sendWhatsAppOrderUpdate({
        phone: targetOrder.customerPhone,
        orderNumber: targetOrder.orderNumber,
        customerName: targetOrder.customerName,
        statusLabel: parsed.status.toUpperCase(),
        trackingNumber: trackingNo,
      }).catch(() => null),
      sendCustomerOrderEmail({
        to: targetOrder.customerEmail,
        orderNumber: targetOrder.orderNumber,
        customerName: targetOrder.customerName,
        status: parsed.status,
        totalIdr: targetOrder.totalIdr,
        courierCode: parsed.courierCode?.trim() || targetOrder.courierCode,
        courierService: targetOrder.courierService,
        trackingNumber: trackingNo,
        eventTitle: statusLabelMap[parsed.status] ?? "Pembaruan Status Pesanan",
      }).catch(() => null),
    ]);
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${parsed.orderId}`);
}

export async function bookBiteshipPickupAction(orderId: string) {
  const session = await assertAdminSession();
  const db = getDb();

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!order) {
    throw new Error("Order tidak ditemukan.");
  }

  if (order.paymentStatus !== "paid") {
    throw new Error(
      "Pesanan belum lunas. Booking pickup hanya boleh dilakukan setelah pembayaran dikonfirmasi.",
    );
  }

  if (order.status === "cancelled" || order.status === "delivered") {
    throw new Error("Pesanan yang sudah dibatalkan/selesai tidak dapat di-booking.");
  }

  if (order.trackingNumber) {
    throw new Error(`Order sudah memiliki nomor resi: ${order.trackingNumber}`);
  }

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  const productIds = items
    .map((i) => i.productId)
    .filter((id): id is string => Boolean(id));
  const prodRows =
    productIds.length > 0
      ? await db.select().from(products).where(inArray(products.id, productIds))
      : [];
  const prodMap = new Map(prodRows.map((p) => [p.id, p]));

  const provider = getShippingProvider();
  const packagingWeightGrams = Number(
    (order.metadata as { coldPackagingWeightGrams?: number } | null)
      ?.coldPackagingWeightGrams ?? 0,
  );
  const netWeightGrams = items.reduce(
    (sum, i) => sum + i.weightGrams * i.quantity,
    0,
  );
  const totalWeightGrams = netWeightGrams + packagingWeightGrams;

  const shipment = await provider.createShipment({
    orderNumber: order.orderNumber,
    courierCode: order.courierCode ?? "paxel",
    courierService: order.courierService ?? "sameday",
    recipient: {
      name: order.shippingAddress.name,
      phone: order.shippingAddress.phone,
      address: order.shippingAddress.address,
      postalCode: order.shippingAddress.postalCode,
      lat: order.shippingAddress.lat,
      lng: order.shippingAddress.lng,
      notes: order.notes ?? undefined,
    },
    items: items.map((i) => {
      const p = i.productId ? prodMap.get(i.productId) : undefined;
      return {
        name: i.productName,
        quantity: i.quantity,
        weightGrams: i.weightGrams,
        priceIdr: i.unitPriceIdr,
        storageType: p?.storageType ?? "chiller",
        shelfLifeDays: p?.shelfLifeDays ?? 5,
      };
    }),
    packagingWeightGrams,
    totalWeightGrams,
  });

  await db.transaction(async (tx) => {
    await tx
      .update(orders)
      .set({
        courierCode: shipment.courierCode,
        trackingNumber: shipment.trackingNumber,
        status: "packed",
        metadata: {
          ...(order.metadata ?? {}),
          externalShipmentId: shipment.externalShipmentId,
          shippingProvider: provider.name,
        },
      })
      .where(eq(orders.id, order.id));

    await tx.insert(orderStatusHistory).values({
      orderId: order.id,
      fromStatus: order.status,
      toStatus: "packed",
      changedBy: `admin:${session.user.email}`,
      reason: `Booking pickup ${provider.name} berhasil. Resi: ${shipment.trackingNumber}`,
    });
  });

  await sendWhatsAppOrderUpdate({
    phone: order.customerPhone,
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    statusLabel: "DIKEMAS & MENUNGGU PICKUP",
    trackingNumber: shipment.trackingNumber,
  }).catch(() => null);

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  return shipment;
}

const manualOrderSchema = z.object({
  channelType: z.enum(["whatsapp", "manual"]).default("whatsapp"),
  customerName: z.string().min(2, "Nama pembeli wajib diisi").max(191),
  customerPhone: z.string().min(6, "No. HP/WA wajib diisi").max(32),
  address: z.string().min(3, "Alamat wajib diisi"),
  city: z.string().min(2, "Kota wajib diisi").max(120),
  province: z.string().min(2).max(120).default("Bali"),
  postalCode: z.string().max(16).default("80234"),
  shippingSegment: z.enum(["local_instant", "domestic_perishable"]).default("local_instant"),
  courierCode: z.string().max(64).default("gojek"),
  courierService: z.string().max(120).default("instant"),
  shippingCostIdr: z.coerce.number().int().min(0).default(0),
  packagingFeeIdr: z.coerce.number().int().min(0).default(0),
  paymentStatus: z.enum(["paid", "pending"]).default("paid"),
  notes: z.string().max(500).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().nullable().optional(),
        quantity: z.coerce.number().int().min(1),
      }),
    )
    .min(1, "Minimal pilih 1 produk"),
});

export async function createManualOrderAction(
  input: z.infer<typeof manualOrderSchema>,
) {
  const session = await assertAdminSession();
  const parsed = manualOrderSchema.parse(input);
  const db = getDb();

  const productIds = Array.from(new Set(parsed.items.map((i) => i.productId)));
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

  for (const reqItem of parsed.items) {
    const product = prodMap.get(reqItem.productId);
    if (!product) {
      throw new Error("Produk tidak ditemukan.");
    }
    const variantsForProd = varRows.filter((v) => v.productId === product.id);
    if (variantsForProd.length > 0 && !reqItem.variantId) {
      throw new Error(`Pilih varian untuk produk "${product.name}".`);
    }
    const variant = reqItem.variantId ? varMap.get(reqItem.variantId) : undefined;
    const unitPriceIdr = variant ? variant.priceIdr : product.basePriceIdr;
    const weightGrams = variant ? variant.weightGrams : product.weightGrams;
    const sku = variant ? variant.sku : product.sku;

    summaryInputs.push({
      priceIdr: unitPriceIdr,
      weightGrams,
      packagingWeightGrams: product.packagingWeightGrams,
      requiresColdPackaging: product.requiresColdPackaging,
      storageType: product.storageType,
      shelfLifeDays: product.shelfLifeDays,
      allowedCourierSegments: product.allowedCourierSegments,
      quantity: reqItem.quantity,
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

  const summary = summarizePerishableCart(summaryInputs);
  const totalIdr =
    summary.subtotalIdr + parsed.shippingCostIdr + parsed.packagingFeeIdr;
  const prefix = parsed.channelType === "whatsapp" ? "WA" : "MAN";
  const orderNumber = `${prefix}-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${randomBytes(2).toString("hex").toUpperCase()}`;
  const orderId = crypto.randomUUID();
  const initialStatus = parsed.paymentStatus === "paid" ? "confirmed" : "new";

  await db.transaction(async (tx) => {
    const allAllocations: BatchAllocationRecord[] = [];
    const itemBatches = new Map<number, string | null>();

    for (let idx = 0; idx < resolvedItems.length; idx++) {
      const item = resolvedItems[idx];
      const allocs = await deductStockFefo(tx, {
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
      });
      for (const a of allocs) {
        allAllocations.push({
          productId: item.productId,
          batchId: a.batchId,
          batchCode: a.batchCode,
          quantity: a.quantity,
        });
      }
      itemBatches.set(idx, allocs[0]?.batchId ?? null);
    }

    await tx.insert(orders).values({
      id: orderId,
      orderNumber,
      channelType: parsed.channelType,
      customerName: parsed.customerName.trim(),
      customerPhone: parsed.customerPhone.trim(),
      shippingAddress: {
        name: parsed.customerName.trim(),
        phone: parsed.customerPhone.trim(),
        address: parsed.address.trim(),
        city: parsed.city.trim(),
        province: parsed.province.trim(),
        postalCode: parsed.postalCode.trim(),
        notes: parsed.notes?.trim(),
      },
      shippingSegment: parsed.shippingSegment,
      courierCode: parsed.courierCode.trim(),
      courierService: parsed.courierService.trim(),
      subtotalIdr: summary.subtotalIdr,
      shippingCostIdr: parsed.shippingCostIdr,
      packagingFeeIdr: parsed.packagingFeeIdr,
      totalIdr,
      status: initialStatus,
      paymentStatus: parsed.paymentStatus,
      reservedUntil:
        parsed.paymentStatus === "pending"
          ? new Date(Date.now() + 24 * 3600_000)
          : null,
      notes: parsed.notes?.trim() || null,
      metadata: {
        source: parsed.channelType,
        hasColdItems: summary.hasColdItems,
        coldPackagingWeightGrams: summary.coldPackagingWeightGrams,
        batchAllocations: allAllocations,
      },
    });

    await tx.insert(orderItems).values(
      resolvedItems.map((item, idx) => ({
        orderId,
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
      orderId,
      fromStatus: null,
      toStatus: initialStatus,
      changedBy: `admin:${session.user.email}`,
      reason: `Order ${parsed.channelType} dicatat manual & stok FEFO dialokasikan.`,
    });

    await tx.insert(paymentTransactions).values({
      orderId,
      provider: "manual_transfer",
      externalRef: `MANUAL-${orderNumber}`,
      method: parsed.channelType === "whatsapp" ? "whatsapp_transfer" : "cash_transfer",
      amountIdr: totalIdr,
      status: parsed.paymentStatus,
      paidAt: parsed.paymentStatus === "paid" ? new Date() : null,
    });
  });

  for (const pid of productIds) {
    await syncProductStockToChannels(pid).catch(() => null);
  }

  revalidatePath("/admin/orders");
  revalidatePath("/admin/products");
  redirect(`/admin/orders/${orderId}`);
}
