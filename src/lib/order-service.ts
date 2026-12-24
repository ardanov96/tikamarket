import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  orders,
  orderItems,
  orderStatusHistory,
  paymentTransactions,
} from "@/db/schema";
import { deductStockFefo, restoreStockBatches } from "@/lib/inventory/fefo";
import type { ParsedPaymentWebhook } from "@/lib/payment/base";
import { syncProductStockToChannels } from "@/lib/sync/stock";

export interface BatchAllocationRecord {
  productId: string;
  batchId: string;
  batchCode: string;
  quantity: number;
}

export async function applyPaymentStatusTransition(
  parsed: ParsedPaymentWebhook,
): Promise<{ found: boolean; alreadyProcessed: boolean; status?: string }> {
  const db = getDb();
  let touchedProductIds: string[] = [];

  const result = await db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, parsed.orderNumber))
      .limit(1);

    if (!order) {
      return { found: false, alreadyProcessed: false };
    }

    if (order.paymentStatus === "paid") {
      return { found: true, alreadyProcessed: true, status: order.status };
    }

    if (parsed.status === "paid") {
      // Kasus kritis: webhook bayar datang terlambat setelah cron/admin membatalkan order
      if (order.status === "cancelled") {
        const items = await tx
          .select()
          .from(orderItems)
          .where(eq(orderItems.orderId, order.id));

        const reAllocated: BatchAllocationRecord[] = [];
        let reAllocationError: string | null = null;

        try {
          for (const item of items) {
            if (!item.productId) {
              throw new Error(`Produk ${item.sku} sudah dihapus.`);
            }
            const allocs = await deductStockFefo(tx, {
              productId: item.productId,
              variantId: item.variantId,
              quantity: item.quantity,
            });
            for (const a of allocs) {
              reAllocated.push({
                productId: item.productId,
                batchId: a.batchId,
                batchCode: a.batchCode,
                quantity: a.quantity,
              });
            }
          }
        } catch (err) {
          reAllocationError =
            err instanceof Error ? err.message : "Stok batch sudah habis.";
          if (reAllocated.length > 0) {
            await restoreStockBatches(tx, reAllocated);
          }
        }

        if (!reAllocationError) {
          touchedProductIds = Array.from(
            new Set(reAllocated.map((a) => a.productId)),
          );
          await tx
            .update(orders)
            .set({
              paymentStatus: "paid",
              status: "confirmed",
              reservedUntil: null,
              metadata: {
                ...(order.metadata ?? {}),
                batchAllocations: reAllocated,
                latePaymentRecovered: true,
              },
            })
            .where(eq(orders.id, order.id));

          await tx
            .update(paymentTransactions)
            .set({
              status: "paid",
              externalRef: parsed.externalRef,
              method: parsed.method ?? null,
              paidAt: parsed.paidAt ?? new Date(),
              rawPayload: parsed.rawPayload,
            })
            .where(eq(paymentTransactions.orderId, order.id));

          await tx.insert(orderStatusHistory).values({
            orderId: order.id,
            fromStatus: "cancelled",
            toStatus: "confirmed",
            changedBy: `payment:${parsed.method ?? "gateway"}`,
            reason:
              "Pembayaran diterima setelah kedaluwarsa; stok FEFO berhasil dialokasikan ulang.",
          });

          return { found: true, alreadyProcessed: false, status: "confirmed" };
        }

        // Stok sudah habis: catat pembayaran masuk agar tidak hilang, tapi tahan di cancelled + flag konflik
        await tx
          .update(orders)
          .set({
            paymentStatus: "paid",
            reservedUntil: null,
            metadata: {
              ...(order.metadata ?? {}),
              latePaymentConflict: true,
              latePaymentError: reAllocationError,
            },
          })
          .where(eq(orders.id, order.id));

        await tx
          .update(paymentTransactions)
          .set({
            status: "paid",
            externalRef: parsed.externalRef,
            method: parsed.method ?? null,
            paidAt: parsed.paidAt ?? new Date(),
            rawPayload: parsed.rawPayload,
          })
          .where(eq(paymentTransactions.orderId, order.id));

        await tx.insert(orderStatusHistory).values({
          orderId: order.id,
          fromStatus: "cancelled",
          toStatus: "cancelled",
          changedBy: `payment:${parsed.method ?? "gateway"}`,
          reason: `KONFLIK PEMBAYARAN TELAT: Dana diterima, tetapi stok habis (${reAllocationError}). Perlu refund atau penjadwalan ulang.`,
        });

        return { found: true, alreadyProcessed: false, status: "cancelled" };
      }

      await tx
        .update(orders)
        .set({
          paymentStatus: "paid",
          status: "confirmed",
          reservedUntil: null,
        })
        .where(eq(orders.id, order.id));

      await tx
        .update(paymentTransactions)
        .set({
          status: "paid",
          externalRef: parsed.externalRef,
          method: parsed.method ?? null,
          paidAt: parsed.paidAt ?? new Date(),
          rawPayload: parsed.rawPayload,
        })
        .where(eq(paymentTransactions.orderId, order.id));

      await tx.insert(orderStatusHistory).values({
        orderId: order.id,
        fromStatus: order.status,
        toStatus: "confirmed",
        changedBy: `payment:${parsed.method ?? "gateway"}`,
        reason: "Pembayaran berhasil dikonfirmasi.",
      });

      return { found: true, alreadyProcessed: false, status: "confirmed" };
    }

    if (parsed.status === "failed" && order.status === "new") {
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

      await tx
        .update(orders)
        .set({
          paymentStatus: "failed",
          status: "cancelled",
          reservedUntil: null,
        })
        .where(eq(orders.id, order.id));

      await tx
        .update(paymentTransactions)
        .set({
          status: "failed",
          externalRef: parsed.externalRef,
          rawPayload: parsed.rawPayload,
        })
        .where(eq(paymentTransactions.orderId, order.id));

      await tx.insert(orderStatusHistory).values({
        orderId: order.id,
        fromStatus: order.status,
        toStatus: "cancelled",
        changedBy: "payment:webhook",
        reason: "Pembayaran gagal atau kedaluwarsa; stok batch dikembalikan.",
      });

      return { found: true, alreadyProcessed: false, status: "cancelled" };
    }

    return { found: true, alreadyProcessed: false, status: order.status };
  });

  for (const productId of touchedProductIds) {
    await syncProductStockToChannels(productId).catch(() => null);
  }

  return result;
}
