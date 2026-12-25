import { eq, or, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { orders, orderStatusHistory, webhookLogs } from "@/db/schema";
import { sendCustomerOrderEmail } from "@/lib/notifications/email";
import { sendWhatsAppOrderUpdate } from "@/lib/notifications/whatsapp";
import {
  parseBiteshipWebhook,
  verifyBiteshipWebhook,
} from "@/lib/shipping/biteship-webhook";

export async function POST(request: NextRequest) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { error: "Database belum terkonfigurasi" },
      { status: 503 },
    );
  }

  const startedAt = Date.now();
  const rawBody = await request.text();
  const secret = process.env.BITESHIP_WEBHOOK_SECRET?.trim() ?? "";

  const db = getDb();

  if (
    !verifyBiteshipWebhook(
      rawBody,
      request.headers,
      request.nextUrl.searchParams,
      secret,
    )
  ) {
    await db.insert(webhookLogs).values({
      channelType: "biteship",
      status: "invalid_signature",
      statusCode: "401",
      error: "Unauthorized Biteship webhook",
      durationMs: String(Date.now() - startedAt),
    });
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = parseBiteshipWebhook(payload);
  if (!parsed) {
    await db.insert(webhookLogs).values({
      channelType: "biteship",
      status: "parse_failed",
      statusCode: "400",
      payload,
      durationMs: String(Date.now() - startedAt),
    });
    return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
  }

  const conditions = [];
  if (parsed.waybillId) {
    conditions.push(eq(orders.trackingNumber, parsed.waybillId));
  }
  if (parsed.externalShipmentId) {
    conditions.push(
      sql`JSON_UNQUOTE(JSON_EXTRACT(${orders.metadata}, '$.externalShipmentId')) = ${parsed.externalShipmentId}`,
    );
  }

  const [order] = await db
    .select()
    .from(orders)
    .where(conditions.length === 1 ? conditions[0] : or(...conditions))
    .limit(1);

  if (!order) {
    await db.insert(webhookLogs).values({
      channelType: "biteship",
      eventType: parsed.rawStatus,
      status: "received",
      statusCode: "404",
      payload,
      error: "Order tidak ditemukan",
      durationMs: String(Date.now() - startedAt),
    });
    return NextResponse.json({ ok: true, matched: false });
  }

  const nextOrderStatus = parsed.mappedOrderStatus;
  const shouldUpdateOrder =
    Boolean(nextOrderStatus) &&
    order.status !== "cancelled" &&
    order.status !== nextOrderStatus;

  await db.transaction(async (tx) => {
    if (shouldUpdateOrder && nextOrderStatus) {
      await tx
        .update(orders)
        .set({
          status: nextOrderStatus,
          trackingNumber: parsed.waybillId ?? order.trackingNumber,
        })
        .where(eq(orders.id, order.id));
    }

    await tx.insert(orderStatusHistory).values({
      orderId: order.id,
      fromStatus: order.status,
      toStatus: shouldUpdateOrder && nextOrderStatus ? nextOrderStatus : order.status,
      changedBy: "webhook:biteship",
      reason: parsed.note,
    });

    await tx.insert(webhookLogs).values({
      channelType: "biteship",
      eventType: parsed.rawStatus,
      status: "processed",
      statusCode: "200",
      payload,
      durationMs: String(Date.now() - startedAt),
    });
  });

  if (shouldUpdateOrder && (nextOrderStatus === "shipped" || nextOrderStatus === "delivered")) {
    const trackingNo = parsed.waybillId ?? order.trackingNumber;
    await Promise.all([
      sendWhatsAppOrderUpdate({
        phone: order.customerPhone,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        statusLabel: nextOrderStatus === "shipped" ? "DIKIRIM" : "SELESAI DITERIMA",
        trackingNumber: trackingNo,
      }).catch(() => null),
      sendCustomerOrderEmail({
        to: order.customerEmail,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        status: nextOrderStatus,
        totalIdr: order.totalIdr,
        courierCode: order.courierCode,
        courierService: order.courierService,
        trackingNumber: trackingNo,
        eventTitle:
          nextOrderStatus === "shipped"
            ? "Paket Anda Sudah Dikirim"
            : "Pesanan Telah Tiba di Tujuan",
      }).catch(() => null),
    ]);
  }

  return NextResponse.json({
    ok: true,
    matched: true,
    orderNumber: order.orderNumber,
    status: shouldUpdateOrder ? nextOrderStatus : order.status,
  });
}
