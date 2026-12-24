"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import {
  channelProducts,
  channels,
  orders,
  orderItems,
  orderStatusHistory,
  products,
  productVariants,
} from "@/db/schema";
import { assertAdminSession } from "@/lib/admin-auth";
import { getChannelAdapter } from "@/lib/integrations/registry";
import { deductStockFefo } from "@/lib/inventory/fefo";
import type { BatchAllocationRecord } from "@/lib/order-service";
import { syncProductStockToChannels } from "@/lib/sync/stock";

const channelConfigSchema = z.object({
  merchantName: z.string().min(2, "Nama toko Paxel Merchant wajib diisi").max(120),
  pickupCity: z.string().max(120).default("Tabanan / Denpasar, Bali"),
  safetyBuffer: z.coerce.number().int().min(0).default(2),
});

export async function upsertPaxelMarketChannelAction(
  input: z.infer<typeof channelConfigSchema>,
) {
  await assertAdminSession();
  const parsed = channelConfigSchema.parse(input);
  const db = getDb();

  const adapter = getChannelAdapter("paxel_market");
  if (!adapter) throw new Error("Adapter paxel_market tidak terdaftar.");

  const validation = await adapter.validateCredentials({
    credentials: { merchantName: parsed.merchantName },
    config: {
      pickupCity: parsed.pickupCity,
      safetyBuffer: parsed.safetyBuffer,
    },
  });

  if (!validation.valid) {
    throw new Error(validation.error ?? "Kredensial tidak valid.");
  }

  const [existing] = await db
    .select()
    .from(channels)
    .where(eq(channels.type, "paxel_market"))
    .limit(1);

  if (existing) {
    await db
      .update(channels)
      .set({
        name: `Paxel Market — ${parsed.merchantName}`,
        credentials: { merchantName: parsed.merchantName },
        config: {
          pickupCity: parsed.pickupCity,
          safetyBuffer: parsed.safetyBuffer,
        },
        status: "connected",
        isActive: true,
        lastSyncAt: new Date(),
        lastError: null,
      })
      .where(eq(channels.id, existing.id));
  } else {
    await db.insert(channels).values({
      type: "paxel_market",
      name: `Paxel Market — ${parsed.merchantName}`,
      credentials: { merchantName: parsed.merchantName },
      config: {
        pickupCity: parsed.pickupCity,
        safetyBuffer: parsed.safetyBuffer,
      },
      status: "connected",
      isActive: true,
      lastSyncAt: new Date(),
    });
  }

  const mapped = await db.select().from(channelProducts);
  for (const m of mapped) {
    await syncProductStockToChannels(m.productId);
  }

  revalidatePath("/admin/channels");
}

const mapSchema = z.object({
  productId: z.string().min(1),
  externalId: z.string().min(1).max(120),
});

export async function mapProductToPaxelMarketAction(
  input: z.infer<typeof mapSchema>,
) {
  await assertAdminSession();
  const parsed = mapSchema.parse(input);
  const db = getDb();

  const [channel] = await db
    .select()
    .from(channels)
    .where(eq(channels.type, "paxel_market"))
    .limit(1);

  if (!channel) {
    throw new Error("Hubungkan channel Paxel Market terlebih dahulu.");
  }

  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, parsed.productId))
    .limit(1);

  if (!product) {
    throw new Error("Produk tidak ditemukan.");
  }

  const [existingMap] = await db
    .select()
    .from(channelProducts)
    .where(
      and(
        eq(channelProducts.channelId, channel.id),
        eq(channelProducts.productId, product.id),
      ),
    )
    .limit(1);

  if (existingMap) {
    await db
      .update(channelProducts)
      .set({
        externalId: parsed.externalId.trim(),
        externalSku: product.sku,
      })
      .where(eq(channelProducts.id, existingMap.id));
  } else {
    await db.insert(channelProducts).values({
      channelId: channel.id,
      productId: product.id,
      externalId: parsed.externalId.trim(),
      externalSku: product.sku,
      syncStatus: "pending",
    });
  }

  await syncProductStockToChannels(product.id);
  revalidatePath("/admin/channels");
}

const paxelOrderSchema = z.object({
  externalOrderId: z.string().min(2, "Nomor order Paxel Market wajib diisi").max(120),
  productId: z.string().min(1),
  variantId: z.string().optional().nullable(),
  quantity: z.coerce.number().int().min(1),
  customerName: z.string().min(2).max(191),
  customerPhone: z.string().min(6).max(32),
  city: z.string().min(2).max(120),
  notes: z.string().max(300).optional(),
});

async function insertSinglePaxelMarketOrder(
  adminEmail: string,
  input: z.infer<typeof paxelOrderSchema>,
) {
  const db = getDb();

  const [channel] = await db
    .select()
    .from(channels)
    .where(eq(channels.type, "paxel_market"))
    .limit(1);

  const [existing] = await db
    .select({ id: orders.id })
    .from(orders)
    .where(
      and(
        eq(orders.channelType, "paxel_market"),
        eq(orders.externalOrderId, input.externalOrderId.trim()),
      ),
    )
    .limit(1);

  if (existing) {
    throw new Error(`Order Paxel Market ${input.externalOrderId} sudah tercatat.`);
  }

  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, input.productId))
    .limit(1);

  if (!product) {
    throw new Error("Produk tidak ditemukan.");
  }

  const productVariantsList = await db
    .select()
    .from(productVariants)
    .where(eq(productVariants.productId, product.id));

  if (productVariantsList.length > 0 && !input.variantId) {
    throw new Error("Produk ini memiliki varian, pilih varian terlebih dahulu.");
  }

  const variant = input.variantId
    ? productVariantsList.find((v) => v.id === input.variantId)
    : undefined;

  const unitPriceIdr = variant ? variant.priceIdr : product.basePriceIdr;
  const weightGrams = variant ? variant.weightGrams : product.weightGrams;
  const sku = variant ? variant.sku : product.sku;
  const subtotalIdr = unitPriceIdr * input.quantity;
  const orderNumber = `PM-${input.externalOrderId.trim().replace(/[^a-zA-Z0-9-]/g, "").slice(0, 24)}-${Date.now().toString().slice(-4)}`;

  await db.transaction(async (tx) => {
    const orderId = crypto.randomUUID();
    const allocations = await deductStockFefo(tx, {
      productId: product.id,
      variantId: variant?.id ?? null,
      quantity: input.quantity,
    });

    const batchAllocations: BatchAllocationRecord[] = allocations.map((a) => ({
      productId: product.id,
      batchId: a.batchId,
      batchCode: a.batchCode,
      quantity: a.quantity,
    }));

    await tx.insert(orders).values({
      id: orderId,
      orderNumber,
      channelId: channel?.id ?? null,
      channelType: "paxel_market",
      externalOrderId: input.externalOrderId.trim(),
      customerName: input.customerName.trim(),
      customerPhone: input.customerPhone.trim(),
      shippingAddress: {
        name: input.customerName.trim(),
        phone: input.customerPhone.trim(),
        address: `Order Paxel Market (${input.city})`,
        city: input.city.trim(),
        province: "Indonesia",
        postalCode: "00000",
      },
      shippingSegment: "domestic_perishable",
      courierCode: "paxel",
      courierService: "paxel_market",
      subtotalIdr,
      shippingCostIdr: 0,
      packagingFeeIdr: 0,
      totalIdr: subtotalIdr,
      status: "confirmed",
      paymentStatus: "paid",
      notes: input.notes?.trim() || null,
      metadata: {
        source: "paxel_market",
        batchAllocations,
      },
    });

    await tx.insert(orderItems).values({
      orderId,
      productId: product.id,
      variantId: variant?.id ?? null,
      batchId: allocations[0]?.batchId ?? null,
      sku,
      productName: product.name,
      variantName: variant?.name ?? null,
      quantity: input.quantity,
      unitPriceIdr,
      weightGrams,
    });

    await tx.insert(orderStatusHistory).values({
      orderId,
      fromStatus: null,
      toStatus: "confirmed",
      changedBy: `admin:${adminEmail}`,
      reason: `Sinkronisasi order Paxel Market (${input.externalOrderId}) & potong stok FEFO.`,
    });
  });

  await syncProductStockToChannels(product.id);
}

export async function recordPaxelMarketOrderAction(
  input: z.infer<typeof paxelOrderSchema>,
) {
  const session = await assertAdminSession();
  const parsed = paxelOrderSchema.parse(input);
  await insertSinglePaxelMarketOrder(session.user.email, parsed);
  revalidatePath("/admin/channels");
  revalidatePath("/admin/orders");
  revalidatePath("/admin/products");
}

export async function importPaxelMarketCsvAction(csvText: string) {
  const session = await assertAdminSession();
  const db = getDb();

  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    throw new Error("Teks CSV kosong.");
  }

  const allProducts = await db.select().from(products);
  const allVariants = await db.select().from(productVariants);
  const prodBySku = new Map(allProducts.map((p) => [p.sku.toUpperCase(), p]));
  const varBySku = new Map(allVariants.map((v) => [v.sku.toUpperCase(), v]));

  let imported = 0;
  const errors: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const row = lines[i].split(",").map((c) => c.trim());
    if (i === 0 && row[0].toLowerCase().includes("externalorderid")) {
      continue;
    }
    const [externalOrderId, skuRaw, qtyRaw, customerName, customerPhone, city] = row;
    if (!externalOrderId || !skuRaw || !qtyRaw) {
      errors.push(`Baris ${i + 1}: format wajib externalOrderId,sku,quantity,customerName,customerPhone,city`);
      continue;
    }

    const sku = skuRaw.toUpperCase();
    const variant = varBySku.get(sku);
    const product = variant
      ? allProducts.find((p) => p.id === variant.productId)
      : prodBySku.get(sku);

    if (!product) {
      errors.push(`Baris ${i + 1}: SKU ${sku} tidak ditemukan.`);
      continue;
    }

    try {
      await insertSinglePaxelMarketOrder(session.user.email, {
        externalOrderId,
        productId: product.id,
        variantId: variant?.id ?? null,
        quantity: Number(qtyRaw),
        customerName: customerName || "Pembeli Paxel Market",
        customerPhone: customerPhone || "0800000000",
        city: city || "Indonesia",
      });
      imported += 1;
    } catch (err) {
      errors.push(
        `Baris ${i + 1} (${externalOrderId}): ${err instanceof Error ? err.message : "gagal"}`,
      );
    }
  }

  revalidatePath("/admin/channels");
  revalidatePath("/admin/orders");
  revalidatePath("/admin/products");

  return { imported, errors };
}
