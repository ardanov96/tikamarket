import { asc, desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import {
  freshnessClaims,
  orders,
  orderItems,
  orderStatusHistory,
  productReviews,
} from "@/db/schema";
import { getShippingProvider } from "@/lib/shipping";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const rl = checkRateLimit(`track:${getClientIp(request)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan pelacakan." },
      { status: 429 },
    );
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { error: "Database belum terkonfigurasi" },
      { status: 503 },
    );
  }

  const orderNumber = request.nextUrl.searchParams
    .get("orderNumber")
    ?.trim()
    .toUpperCase();
  const phoneLast4 = request.nextUrl.searchParams
    .get("phoneLast4")
    ?.replace(/\D/g, "")
    .slice(-4);

  if (!orderNumber || !phoneLast4 || phoneLast4.length !== 4) {
    return NextResponse.json(
      { error: "Masukkan nomor order dan 4 digit terakhir nomor HP." },
      { status: 400 },
    );
  }

  const db = getDb();
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber))
    .limit(1);

  if (!order) {
    return NextResponse.json(
      { error: "Pesanan tidak ditemukan." },
      { status: 404 },
    );
  }

  const digits = order.customerPhone.replace(/\D/g, "");
  if (digits.slice(-4) !== phoneLast4) {
    return NextResponse.json(
      { error: "Kombinasi nomor order dan 4 digit HP tidak cocok." },
      { status: 403 },
    );
  }

  const [items, history, claims, reviews] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
    db
      .select()
      .from(orderStatusHistory)
      .where(eq(orderStatusHistory.orderId, order.id))
      .orderBy(asc(orderStatusHistory.createdAt)),
    db
      .select({
        id: freshnessClaims.id,
        issueType: freshnessClaims.issueType,
        requestedResolution: freshnessClaims.requestedResolution,
        description: freshnessClaims.description,
        evidenceUrl: freshnessClaims.evidenceUrl,
        status: freshnessClaims.status,
        refundAmountIdr: freshnessClaims.refundAmountIdr,
        adminNotes: freshnessClaims.adminNotes,
        createdAt: freshnessClaims.createdAt,
      })
      .from(freshnessClaims)
      .where(eq(freshnessClaims.orderId, order.id))
      .orderBy(desc(freshnessClaims.createdAt)),
    db
      .select({ productId: productReviews.productId })
      .from(productReviews)
      .where(eq(productReviews.orderId, order.id)),
  ]);

  let courierTracking = null;
  if (order.trackingNumber && order.courierCode) {
    try {
      courierTracking = await getShippingProvider().trackShipment(
        order.trackingNumber,
        order.courierCode,
      );
    } catch {
      courierTracking = null;
    }
  }

  return NextResponse.json({
    order: {
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      city: order.shippingAddress.city,
      province: order.shippingAddress.province,
      shippingSegment: order.shippingSegment,
      courierCode: order.courierCode,
      courierService: order.courierService,
      trackingNumber: order.trackingNumber,
      scheduledDeliveryDate: order.scheduledDeliveryDate,
      subtotalIdr: order.subtotalIdr,
      shippingCostIdr: order.shippingCostIdr,
      packagingFeeIdr: order.packagingFeeIdr,
      voucherCode: order.voucherCode,
      discountIdr: order.discountIdr,
      totalIdr: order.totalIdr,
      status: order.status,
      paymentStatus: order.paymentStatus,
      reservedUntil: order.reservedUntil,
      orderedAt: order.orderedAt,
    },
    items,
    history,
    claims,
    reviewedProductIds: reviews.map((r) => r.productId),
    courierTracking,
  });
}
