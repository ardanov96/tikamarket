"use server";

import {
  and,
  eq,
  inArray,
  isNull,
} from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import {
  inventoryBatches,
  productImages,
  products,
  productVariants,
  restockAlerts,
} from "@/db/schema";
import { assertAdminSession } from "@/lib/admin-auth";
import { syncProductStockFromBatches } from "@/lib/inventory/fefo";
import { sendTransactionalEmail } from "@/lib/notifications/email";
import { notifyOwnerAlert } from "@/lib/notifications/owner-alert";
import { syncProductStockToChannels } from "@/lib/sync/stock";
import { slugify } from "@/lib/utils";
import { normalizeWholesaleTiers } from "@/lib/wholesale";

const productInputSchema = z.object({
  sku: z.string().min(2, "SKU minimal 2 karakter").max(64),
  slug: z.string().max(191).optional(),
  name: z.string().min(2, "Nama produk minimal 2 karakter").max(191),
  description: z.string().optional(),
  category: z.string().min(2, "Kategori wajib diisi").max(64),
  origin: z.string().max(120).default("Pupuan, Tabanan, Bali"),
  storageType: z.enum(["ambient", "chiller", "frozen"]).default("chiller"),
  shelfLifeDays: z.coerce.number().int().min(1).default(5),
  requiresColdPackaging: z.boolean().default(true),
  packagingWeightGrams: z.coerce.number().int().min(0).default(150),
  allowedCourierSegments: z
    .array(z.enum(["local_instant", "domestic_perishable"]))
    .min(1, "Pilih minimal 1 segmen pengiriman"),
  basePriceIdr: z.coerce.number().int().min(100),
  costPriceIdr: z.coerce.number().int().min(0).optional().nullable(),
  weightGrams: z.coerce.number().int().min(10).default(500),
  lowStockThreshold: z.coerce.number().int().min(0).default(5),
  status: z.enum(["draft", "active", "archived"]).default("active"),
  wholesaleTiers: z
    .array(
      z.object({
        minQty: z.coerce.number().int().min(2),
        discountPercent: z.coerce.number().int().min(1).max(80),
      }),
    )
    .optional(),
  imageUrls: z.array(z.string()).optional(),
  initialBatch: z
    .object({
      batchCode: z.string().min(2),
      harvestDate: z.string().min(1),
      expiryDate: z.string().min(1),
      qtyInitial: z.coerce.number().int().min(1),
    })
    .optional(),
});

export async function createProductAction(
  input: z.infer<typeof productInputSchema>,
) {
  await assertAdminSession();
  const parsed = productInputSchema.parse(input);
  const db = getDb();

  const productId = crypto.randomUUID();
  const slug = slugify(parsed.slug || parsed.name);

  const tiers = normalizeWholesaleTiers(parsed.wholesaleTiers);

  try {
    await db.transaction(async (tx) => {
      await tx.insert(products).values({
        id: productId,
        sku: parsed.sku.trim().toUpperCase(),
        slug,
        name: parsed.name.trim(),
        description: parsed.description || null,
        category: parsed.category.trim(),
        origin: parsed.origin.trim(),
        storageType: parsed.storageType,
        shelfLifeDays: parsed.shelfLifeDays,
        requiresColdPackaging: parsed.requiresColdPackaging,
        packagingWeightGrams: parsed.packagingWeightGrams,
        allowedCourierSegments: parsed.allowedCourierSegments,
        basePriceIdr: parsed.basePriceIdr,
        costPriceIdr: parsed.costPriceIdr ?? null,
        weightGrams: parsed.weightGrams,
        stock: 0,
        lowStockThreshold: parsed.lowStockThreshold,
        status: parsed.status,
        metadata: tiers.length > 0 ? { wholesaleTiers: tiers } : null,
      });

      if (parsed.imageUrls && parsed.imageUrls.length > 0) {
        await tx.insert(productImages).values(
          parsed.imageUrls.map((url, idx) => ({
            productId,
            url,
            alt: parsed.name,
            position: idx,
          })),
        );
      }

      if (parsed.initialBatch) {
        await tx.insert(inventoryBatches).values({
          productId,
          batchCode: parsed.initialBatch.batchCode.trim().toUpperCase(),
          harvestDate: new Date(parsed.initialBatch.harvestDate),
          expiryDate: new Date(parsed.initialBatch.expiryDate),
          qtyInitial: parsed.initialBatch.qtyInitial,
          qtyRemaining: parsed.initialBatch.qtyInitial,
        });
        await syncProductStockFromBatches(tx, productId);
      }
    });
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code === "ER_DUP_ENTRY") {
      throw new Error("SKU atau slug produk sudah digunakan. Gunakan nilai lain.");
    }
    throw err;
  }

  revalidatePath("/admin/products");
  redirect(`/admin/products/${productId}`);
}

export async function updateProductAction(
  productId: string,
  input: Omit<z.infer<typeof productInputSchema>, "initialBatch" | "imageUrls">,
) {
  await assertAdminSession();
  const parsed = productInputSchema
    .omit({ initialBatch: true, imageUrls: true })
    .parse(input);
  const db = getDb();
  const [existingProd] = await db
    .select({ metadata: products.metadata })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);
  const tiers = normalizeWholesaleTiers(parsed.wholesaleTiers);
  const nextMetadata = {
    ...(existingProd?.metadata ?? {}),
    wholesaleTiers: tiers,
  };

  await db
    .update(products)
    .set({
      sku: parsed.sku.trim().toUpperCase(),
      slug: slugify(parsed.slug || parsed.name),
      name: parsed.name.trim(),
      description: parsed.description || null,
      category: parsed.category.trim(),
      origin: parsed.origin.trim(),
      storageType: parsed.storageType,
      shelfLifeDays: parsed.shelfLifeDays,
      requiresColdPackaging: parsed.requiresColdPackaging,
      packagingWeightGrams: parsed.packagingWeightGrams,
      allowedCourierSegments: parsed.allowedCourierSegments,
      basePriceIdr: parsed.basePriceIdr,
      costPriceIdr: parsed.costPriceIdr ?? null,
      weightGrams: parsed.weightGrams,
      lowStockThreshold: parsed.lowStockThreshold,
      status: parsed.status,
      metadata: nextMetadata,
    })
    .where(eq(products.id, productId));

  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${productId}`);
}

export async function deleteProductAction(productId: string) {
  await assertAdminSession();
  const db = getDb();
  await db.delete(products).where(eq(products.id, productId));
  revalidatePath("/admin/products");
  redirect("/admin/products");
}

export async function addProductImageAction(productId: string, url: string) {
  await assertAdminSession();
  const db = getDb();
  await db.insert(productImages).values({
    productId,
    url,
    position: 0,
  });
  revalidatePath(`/admin/products/${productId}`);
}

export async function deleteProductImageAction(imageId: string, productId: string) {
  await assertAdminSession();
  const db = getDb();
  await db.delete(productImages).where(eq(productImages.id, imageId));
  revalidatePath(`/admin/products/${productId}`);
}

const variantSchema = z.object({
  productId: z.string().min(1),
  sku: z.string().min(2).max(64),
  name: z.string().min(1).max(120),
  priceIdr: z.coerce.number().int().min(100),
  weightGrams: z.coerce.number().int().min(10),
});

export async function createVariantAction(input: z.infer<typeof variantSchema>) {
  await assertAdminSession();
  const parsed = variantSchema.parse(input);
  const db = getDb();

  await db.transaction(async (tx) => {
    await tx.insert(productVariants).values({
      productId: parsed.productId,
      sku: parsed.sku.trim().toUpperCase(),
      name: parsed.name.trim(),
      priceIdr: parsed.priceIdr,
      weightGrams: parsed.weightGrams,
      stock: 0,
    });
    await syncProductStockFromBatches(tx, parsed.productId);
  });

  revalidatePath(`/admin/products/${parsed.productId}`);
}

export async function deleteVariantAction(variantId: string, productId: string) {
  await assertAdminSession();
  const db = getDb();
  await db.transaction(async (tx) => {
    await tx.delete(productVariants).where(eq(productVariants.id, variantId));
    await syncProductStockFromBatches(tx, productId);
  });
  revalidatePath(`/admin/products/${productId}`);
}

const batchSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().optional().nullable(),
  batchCode: z.string().min(2, "Kode batch wajib diisi").max(64),
  harvestDate: z.string().min(1),
  expiryDate: z.string().min(1),
  qtyInitial: z.coerce.number().int().min(1),
  notes: z.string().optional(),
});

export async function addHarvestBatchAction(input: z.infer<typeof batchSchema>) {
  await assertAdminSession();
  const parsed = batchSchema.parse(input);
  const db = getDb();

  await db.transaction(async (tx) => {
    await tx.insert(inventoryBatches).values({
      productId: parsed.productId,
      variantId: parsed.variantId || null,
      batchCode: parsed.batchCode.trim().toUpperCase(),
      harvestDate: new Date(parsed.harvestDate),
      expiryDate: new Date(parsed.expiryDate),
      qtyInitial: parsed.qtyInitial,
      qtyRemaining: parsed.qtyInitial,
      notes: parsed.notes || null,
    });
    await syncProductStockFromBatches(tx, parsed.productId);
  });

  await syncProductStockToChannels(parsed.productId).catch(() => null);

  // Kirim notifikasi panen ulang ke pembeli yang menunggu restock produk ini
  const pendingAlerts = await db
    .select()
    .from(restockAlerts)
    .where(
      and(
        eq(restockAlerts.productId, parsed.productId),
        isNull(restockAlerts.notifiedAt),
      ),
    );

  if (pendingAlerts.length > 0) {
    const baseUrl = (
      process.env.NEXT_PUBLIC_APP_URL || "https://tikafarms.id"
    ).replace(/\/$/, "");
    const sampleSlug = pendingAlerts[0].productSlug;
    const sampleName = pendingAlerts[0].productName;
    const productUrl = `${baseUrl}/produk/${sampleSlug}`;

    const emailTargets = pendingAlerts.filter((a) => a.channel === "email");
    const waTargets = pendingAlerts.filter((a) => a.channel === "whatsapp");

    for (const target of emailTargets) {
      await sendTransactionalEmail({
        to: target.contact,
        subject: `[Tika Farms] ${target.productName} Sudah Panen Kembali!`,
        text: `Halo, hasil kebun ${target.productName} sudah tersedia kembali di Tika Farms Pupuan (${parsed.qtyInitial} unit baru). Pesan sebelum kehabisan: ${productUrl}`,
        html: `<div style="font-family:sans-serif;color:#163d28;padding:16px;border:1px solid #cfe0d2;border-radius:10px;max-width:520px;"><h3 style="margin:0 0 8px;">${target.productName} Sudah Panen Lagi!</h3><p style="font-size:13px;">Stok segar batch <strong>${parsed.batchCode.toUpperCase()}</strong> baru saja masuk dari Kebun Pupuan.</p><a href="${productUrl}" style="display:inline-block;background:#c86d2d;color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:600;font-size:13px;">Pesan Sekarang</a></div>`,
      }).catch(() => null);
    }

    if (waTargets.length > 0) {
      await notifyOwnerAlert({
        title: `Restock Alert: ${sampleName} (${waTargets.length} kontak WA menunggu)`,
        lines: [
          `Batch baru ${parsed.batchCode.toUpperCase()} (+${parsed.qtyInitial} unit) sudah masuk.`,
          `Hubungi pelanggan WA berikut: ${waTargets.map((w) => `+${w.contact}`).join(", ")}`,
        ],
        linkPath: `/produk/${sampleSlug}`,
      }).catch(() => null);
    }

    await db
      .update(restockAlerts)
      .set({ notifiedAt: new Date() })
      .where(
        inArray(
          restockAlerts.id,
          pendingAlerts.map((a) => a.id),
        ),
      );
  }

  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${parsed.productId}`);
}

export async function deleteBatchAction(batchId: string, productId: string) {
  await assertAdminSession();
  const db = getDb();
  await db.transaction(async (tx) => {
    await tx.delete(inventoryBatches).where(eq(inventoryBatches.id, batchId));
    await syncProductStockFromBatches(tx, productId);
  });
  await syncProductStockToChannels(productId).catch(() => null);
  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${productId}`);
}
