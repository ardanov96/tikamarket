import { and, asc, eq, gt, isNull, sql } from "drizzle-orm";
import type { Database } from "@/db";
import { inventoryBatches, products, productVariants } from "@/db/schema";

type DbOrTx = Pick<Database, "select" | "update">;

/**
 * Sinkronkan kolom `stock` pada `products` dan `product_variants`
 * berdasarkan batch panen aktif (`qtyRemaining > 0` dan belum kedaluwarsa).
 */
export async function syncProductStockFromBatches(
  db: DbOrTx,
  productId: string,
): Promise<{ totalProductStock: number }> {
  const now = new Date();
  const activeBatches = await db
    .select()
    .from(inventoryBatches)
    .where(
      and(
        eq(inventoryBatches.productId, productId),
        gt(inventoryBatches.qtyRemaining, 0),
        gt(inventoryBatches.expiryDate, now),
      ),
    );

  const variants = await db
    .select({ id: productVariants.id })
    .from(productVariants)
    .where(eq(productVariants.productId, productId));

  if (variants.length > 0) {
    const stockByVariant = new Map<string, number>();
    let unassignedQty = 0;

    for (const batch of activeBatches) {
      if (batch.variantId) {
        stockByVariant.set(
          batch.variantId,
          (stockByVariant.get(batch.variantId) ?? 0) + batch.qtyRemaining,
        );
      } else {
        unassignedQty += batch.qtyRemaining;
      }
    }

    for (const v of variants) {
      const qty = stockByVariant.get(v.id) ?? 0;
      await db
        .update(productVariants)
        .set({ stock: qty })
        .where(eq(productVariants.id, v.id));
    }

    const totalVariantStock = Array.from(stockByVariant.values()).reduce(
      (sum, q) => sum + q,
      0,
    );
    const totalProductStock = totalVariantStock + unassignedQty;

    await db
      .update(products)
      .set({ stock: totalProductStock })
      .where(eq(products.id, productId));

    return { totalProductStock };
  }

  const totalProductStock = activeBatches.reduce(
    (sum, b) => sum + b.qtyRemaining,
    0,
  );

  await db
    .update(products)
    .set({ stock: totalProductStock })
    .where(eq(products.id, productId));

  return { totalProductStock };
}

export interface FefoAllocation {
  batchId: string;
  batchCode: string;
  quantity: number;
}

/**
 * Kurangi stok batch menggunakan prinsip FEFO (First Expired, First Out).
 * Harus dipanggil di dalam `db.transaction(...)` saat checkout atau order Paxel Market.
 */
export async function deductStockFefo(
  db: DbOrTx,
  input: { productId: string; variantId?: string | null; quantity: number },
): Promise<FefoAllocation[]> {
  if (input.quantity <= 0) {
    throw new Error("Jumlah pengurangan stok harus > 0.");
  }

  const now = new Date();
  const whereClause = input.variantId
    ? and(
        eq(inventoryBatches.productId, input.productId),
        eq(inventoryBatches.variantId, input.variantId),
        gt(inventoryBatches.qtyRemaining, 0),
        gt(inventoryBatches.expiryDate, now),
      )
    : and(
        eq(inventoryBatches.productId, input.productId),
        isNull(inventoryBatches.variantId),
        gt(inventoryBatches.qtyRemaining, 0),
        gt(inventoryBatches.expiryDate, now),
      );

  const batches = await db
    .select()
    .from(inventoryBatches)
    .where(whereClause)
    .orderBy(asc(inventoryBatches.expiryDate), asc(inventoryBatches.harvestDate));

  let remaining = input.quantity;
  const allocations: FefoAllocation[] = [];

  for (const batch of batches) {
    if (remaining <= 0) break;
    const take = Math.min(batch.qtyRemaining, remaining);

    const [resultHeader] = await db
      .update(inventoryBatches)
      .set({
        qtyRemaining: sql`${inventoryBatches.qtyRemaining} - ${take}`,
      })
      .where(
        and(
          eq(inventoryBatches.id, batch.id),
          sql`${inventoryBatches.qtyRemaining} >= ${take}`,
        ),
      );

    if (resultHeader.affectedRows === 0) {
      throw new Error(`Stok batch ${batch.batchCode} berubah saat transaksi.`);
    }

    allocations.push({
      batchId: batch.id,
      batchCode: batch.batchCode,
      quantity: take,
    });
    remaining -= take;
  }

  if (remaining > 0) {
    throw new Error(
      `Stok segar aktif tidak mencukupi (kurang ${remaining} unit).`,
    );
  }

  await syncProductStockFromBatches(db, input.productId);
  return allocations;
}

/**
 * Kembalikan stok batch saat order unpaid kedaluwarsa atau dibatalkan.
 */
export async function restoreStockBatches(
  db: DbOrTx,
  allocations: Array<{ productId: string; batchId: string; quantity: number }>,
): Promise<void> {
  const touchedProductIds = new Set<string>();

  for (const alloc of allocations) {
    if (alloc.quantity <= 0) continue;
    await db
      .update(inventoryBatches)
      .set({
        qtyRemaining: sql`${inventoryBatches.qtyRemaining} + ${alloc.quantity}`,
      })
      .where(eq(inventoryBatches.id, alloc.batchId));
    touchedProductIds.add(alloc.productId);
  }

  for (const productId of touchedProductIds) {
    await syncProductStockFromBatches(db, productId);
  }
}
