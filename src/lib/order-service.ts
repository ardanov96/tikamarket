import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  orders,
  orderItems,
  orderStatusHistory,
  paymentTransactions,
  vouchers,
} from "@/db/schema";
import { deductStockFefo, restoreStockBatches } from "@/lib/inventory/fefo";
import { sendCustomerOrderEmail } from "@/lib/notifications/email";
import { notifyOwnerAlert } from "@/lib/notifications/owner-alert";
import type { ParsedPaymentWebhook } from "@/lib/payment/base";
import { syncProductStockToChannels } from "@/lib/sync/stock";
import { formatRupiah } from "@/lib/utils";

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
  let notifyPaidOrder: typeof orders.$inferSelect | null = null;
  let notifyLateConflictOrder: {
    order: typeof orders.$inferSelect;
    error: string;
  } | null = null;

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

          notifyPaidOrder = order;
          return { found: true, alreadyProcessed: false, status: "confirmed" };
        }

        // Stok sudah habis: catat pembayaran masuk agar tidak hilang, tapi tahan di cancelled + flag konflik
        notifyLateConflictOrder = { order, error: reAllocationError };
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

      notifyPaidOrder = order;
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

      if (order.voucherCode) {
        await tx
          .update(vouchers)
          .set({ usedCount: sql`GREATEST(0, ${vouchers.usedCount} - 1)` })
          .where(eq(vouchers.code, order.voucherCode));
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

  if (notifyPaidOrder) {
    const o: typeof orders.$inferSelect = notifyPaidOrder;
    await Promise.all([
      sendCustomerOrderEmail({
        to: o.customerEmail,
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        status: "confirmed",
        totalIdr: o.totalIdr,
        courierCode: o.courierCode,
        courierService: o.courierService,
        trackingNumber: o.trackingNumber,
        scheduledDeliveryDate: o.scheduledDeliveryDate,
        eventTitle: "Pembayaran Berhasil Dikonfirmasi",
      }).catch(() => null),
      notifyOwnerAlert({
        title: `Order Baru Lunas (#${o.orderNumber})`,
        lines: [
          `Pembeli: ${o.customerName} (${o.customerPhone})`,
          `Tujuan: ${o.shippingAddress.city}, ${o.shippingAddress.province}`,
          `Kurir: ${(o.courierCode ?? "-").toUpperCase()} (${o.courierService ?? "-"})`,
          o.scheduledDeliveryDate ? `Jadwal Kirim: ${o.scheduledDeliveryDate}` : null,
          `Total Bayar: ${formatRupiah(o.totalIdr)}`,
        ].filter(Boolean) as string[],
        linkPath: `/admin/orders/${o.id}`,
      }).catch(() => null),
    ]);
  }

  if (notifyLateConflictOrder) {
    const c: { order: typeof orders.$inferSelect; error: string } = notifyLateConflictOrder;
    await notifyOwnerAlert({
      title: `PERHATIAN: Konflik Pembayaran Telat (#${c.order.orderNumber})`,
      lines: [
        `Dana masuk setelah batas reservasi habis, namun stok batch kosong (${c.error}).`,
        `Pembeli: ${c.order.customerName} (${c.order.customerPhone})`,
        `Total: ${formatRupiah(c.order.totalIdr)} — Segera proses refund atau jadwalkan ulang.`,
      ],
      linkPath: `/admin/orders/${c.order.id}`,
    }).catch(() => null);
  }

  return result;
}
