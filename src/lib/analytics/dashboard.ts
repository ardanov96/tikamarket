import { desc, eq, gt } from "drizzle-orm";
import { getDb } from "@/db";
import {
  freshnessClaims,
  inventoryBatches,
  orders,
  orderItems,
  products,
} from "@/db/schema";

export interface DailyRevenuePoint {
  dateLabel: string;
  revenueIdr: number;
  orderCount: number;
}

export interface ChannelBreakdown {
  channelType: string;
  orderCount: number;
  revenueIdr: number;
}

export interface BestSellerRow {
  sku: string;
  productName: string;
  qtySold: number;
  revenueIdr: number;
}

export interface BatchRiskRow {
  id: string;
  batchCode: string;
  productId: string;
  productName: string;
  sku: string;
  qtyRemaining: number;
  daysLeft: number;
  expiryDate: Date;
  estimatedLossIdr: number;
}

export interface AnalyticsSnapshot {
  revenue7dIdr: number;
  revenue30dIdr: number;
  paidOrderCount30d: number;
  avgOrderValueIdr: number;
  dailyRevenue: DailyRevenuePoint[];
  channelBreakdown: ChannelBreakdown[];
  bestSellers: BestSellerRow[];
  expiringSoonBatches: BatchRiskRow[];
  expiredWasteBatches: BatchRiskRow[];
  totalWasteValueIdr: number;
  claimsSummary: {
    totalClaims: number;
    pendingClaims: number;
    approvedRefundIdr: number;
    approvedReshipCount: number;
  };
}

export async function getAnalyticsSnapshot(): Promise<AnalyticsSnapshot> {
  const empty: AnalyticsSnapshot = {
    revenue7dIdr: 0,
    revenue30dIdr: 0,
    paidOrderCount30d: 0,
    avgOrderValueIdr: 0,
    dailyRevenue: [],
    channelBreakdown: [],
    bestSellers: [],
    expiringSoonBatches: [],
    expiredWasteBatches: [],
    totalWasteValueIdr: 0,
    claimsSummary: {
      totalClaims: 0,
      pendingClaims: 0,
      approvedRefundIdr: 0,
      approvedReshipCount: 0,
    },
  };

  if (!process.env.DATABASE_URL) return empty;

  const db = getDb();
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86400_000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400_000);

  const [paidOrders, allOrderItems, batchRows, productRows, claimRows] =
    await Promise.all([
      db
        .select()
        .from(orders)
        .where(eq(orders.paymentStatus, "paid"))
        .orderBy(desc(orders.orderedAt)),
      db.select().from(orderItems),
      db
        .select()
        .from(inventoryBatches)
        .where(gt(inventoryBatches.qtyRemaining, 0)),
      db.select().from(products),
      db.select().from(freshnessClaims),
    ]);

  const prodMap = new Map(productRows.map((p) => [p.id, p]));
  const paid30d = paidOrders.filter((o) => o.orderedAt >= thirtyDaysAgo);
  const paid7d = paidOrders.filter((o) => o.orderedAt >= sevenDaysAgo);

  const revenue30dIdr = paid30d.reduce((sum, o) => sum + o.totalIdr, 0);
  const revenue7dIdr = paid7d.reduce((sum, o) => sum + o.totalIdr, 0);
  const paidOrderCount30d = paid30d.length;
  const avgOrderValueIdr =
    paidOrderCount30d > 0 ? Math.round(revenue30dIdr / paidOrderCount30d) : 0;

  // Daily revenue 7 hari terakhir
  const dailyMap = new Map<string, { revenueIdr: number; orderCount: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400_000);
    const key = d.toISOString().slice(0, 10);
    dailyMap.set(key, { revenueIdr: 0, orderCount: 0 });
  }
  for (const o of paid7d) {
    const key = new Date(o.orderedAt).toISOString().slice(0, 10);
    const cur = dailyMap.get(key);
    if (cur) {
      cur.revenueIdr += o.totalIdr;
      cur.orderCount += 1;
    }
  }
  const dailyRevenue: DailyRevenuePoint[] = Array.from(dailyMap.entries()).map(
    ([dateStr, val]) => ({
      dateLabel: dateStr.slice(5),
      revenueIdr: val.revenueIdr,
      orderCount: val.orderCount,
    }),
  );

  // Breakdown per channel (30d)
  const chMap = new Map<string, { orderCount: number; revenueIdr: number }>();
  for (const o of paid30d) {
    const cur = chMap.get(o.channelType) ?? { orderCount: 0, revenueIdr: 0 };
    cur.orderCount += 1;
    cur.revenueIdr += o.totalIdr;
    chMap.set(o.channelType, cur);
  }
  const channelBreakdown: ChannelBreakdown[] = Array.from(chMap.entries()).map(
    ([channelType, val]) => ({
      channelType,
      orderCount: val.orderCount,
      revenueIdr: val.revenueIdr,
    }),
  );

  // Best sellers (paid orders 30d)
  const paidOrderIds = new Set(paid30d.map((o) => o.id));
  const bestMap = new Map<string, BestSellerRow>();
  for (const item of allOrderItems) {
    if (!paidOrderIds.has(item.orderId)) continue;
    const cur = bestMap.get(item.sku) ?? {
      sku: item.sku,
      productName: item.productName,
      qtySold: 0,
      revenueIdr: 0,
    };
    cur.qtySold += item.quantity;
    cur.revenueIdr += item.unitPriceIdr * item.quantity;
    bestMap.set(item.sku, cur);
  }
  const bestSellers = Array.from(bestMap.values())
    .sort((a, b) => b.qtySold - a.qtySold)
    .slice(0, 8);

  // Risk & Waste/Spoilage batches
  const expiringSoonBatches: BatchRiskRow[] = [];
  const expiredWasteBatches: BatchRiskRow[] = [];

  for (const b of batchRows) {
    const prod = prodMap.get(b.productId);
    if (!prod) continue;
    const daysLeft = Math.ceil(
      (new Date(b.expiryDate).getTime() - now.getTime()) / 86400_000,
    );
    const unitCost = prod.costPriceIdr ?? Math.round(prod.basePriceIdr * 0.6);
    const row: BatchRiskRow = {
      id: b.id,
      batchCode: b.batchCode,
      productId: prod.id,
      productName: prod.name,
      sku: prod.sku,
      qtyRemaining: b.qtyRemaining,
      daysLeft,
      expiryDate: b.expiryDate,
      estimatedLossIdr: b.qtyRemaining * unitCost,
    };

    if (daysLeft <= 0) {
      expiredWasteBatches.push(row);
    } else if (daysLeft <= 2) {
      expiringSoonBatches.push(row);
    }
  }

  const totalWasteValueIdr = expiredWasteBatches.reduce(
    (sum, b) => sum + b.estimatedLossIdr,
    0,
  );

  const claimsSummary = {
    totalClaims: claimRows.length,
    pendingClaims: claimRows.filter((c) => c.status === "pending").length,
    approvedRefundIdr: claimRows
      .filter((c) => c.status === "approved_refund")
      .reduce((sum, c) => sum + c.refundAmountIdr, 0),
    approvedReshipCount: claimRows.filter((c) => c.status === "approved_reship")
      .length,
  };

  return {
    revenue7dIdr,
    revenue30dIdr,
    paidOrderCount30d,
    avgOrderValueIdr,
    dailyRevenue,
    channelBreakdown,
    bestSellers,
    expiringSoonBatches: expiringSoonBatches.sort(
      (a, b) => a.daysLeft - b.daysLeft,
    ),
    expiredWasteBatches: expiredWasteBatches.sort(
      (a, b) => a.daysLeft - b.daysLeft,
    ),
    totalWasteValueIdr,
    claimsSummary,
  };
}
