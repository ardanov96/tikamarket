import { timingSafeEqual } from "node:crypto";
import { and, eq, gt, lt, lte, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import {
  inventoryBatches,
  orders,
  orderStatusHistory,
  paymentTransactions,
  vouchers,
} from "@/db/schema";
import { restoreStockBatches } from "@/lib/inventory/fefo";
import { notifyOwnerAlert } from "@/lib/notifications/owner-alert";
import type { BatchAllocationRecord } from "@/lib/order-service";
import { syncProductStockToChannels } from "@/lib/sync/stock";

function isAuthorizedCron(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || secret.length < 16) return false;
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  if (!token) return false;
  const a = Buffer.from(secret, "utf8");
  const b = Buffer.from(token, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request: NextRequest) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ ok: true, expiredCount: 0 });
  }

  const db = getDb();
  const now = new Date();
  const expiredOrders = await db
    .select()
    .from(orders)
    .where(
      and(
        eq(orders.status, "new"),
        eq(orders.paymentStatus, "pending"),
        lt(orders.reservedUntil, now),
      ),
    )
    .limit(50);

  let expiredCount = 0;
  const touchedProductIds = new Set<string>();

  for (const order of expiredOrders) {
    await db.transaction(async (tx) => {
      const metadata = (order.metadata ?? {}) as {
        batchAllocations?: BatchAllocationRecord[];
      };
      const allocations = metadata.batchAllocations ?? [];
      if (allocations.length > 0) {
        await restoreStockBatches(tx, allocations);
        for (const a of allocations) touchedProductIds.add(a.productId);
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
          status: "cancelled",
          paymentStatus: "failed",
          reservedUntil: null,
        })
        .where(eq(orders.id, order.id));

      await tx
        .update(paymentTransactions)
        .set({ status: "failed" })
        .where(eq(paymentTransactions.orderId, order.id));

      await tx.insert(orderStatusHistory).values({
        orderId: order.id,
        fromStatus: order.status,
        toStatus: "cancelled",
        changedBy: "cron:expire-orders",
        reason: "Batas waktu pembayaran habis; stok batch segar dikembalikan.",
      });
    });
    expiredCount += 1;
  }

  for (const productId of touchedProductIds) {
    await syncProductStockToChannels(productId).catch(() => null);
  }

  // Cek batch segar yang mendekati kedaluwarsa dalam 24 jam ke depan untuk alert owner
  const tomorrow = new Date(now.getTime() + 86400_000);
  const expiringBatches = await db
    .select({
      batchCode: inventoryBatches.batchCode,
      qtyRemaining: inventoryBatches.qtyRemaining,
      expiryDate: inventoryBatches.expiryDate,
    })
    .from(inventoryBatches)
    .where(
      and(
        gt(inventoryBatches.qtyRemaining, 0),
        gt(inventoryBatches.expiryDate, now),
        lte(inventoryBatches.expiryDate, tomorrow),
      ),
    )
    .limit(10);

  if (expiringBatches.length > 0) {
    await notifyOwnerAlert({
      title: `Peringatan Batch Mendekati Kedaluwarsa (${expiringBatches.length} batch)`,
      lines: expiringBatches.map(
        (b) =>
          `${b.batchCode}: sisa ${b.qtyRemaining} unit (kedaluwarsa ${b.expiryDate.toLocaleDateString("id-ID")})`,
      ),
      linkPath: "/admin/analytics",
    }).catch(() => null);
  }

  return NextResponse.json({
    ok: true,
    expiredCount,
    expiringBatchAlerts: expiringBatches.length,
  });
}
