import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { orderItems, orders, productReviews } from "@/db/schema";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const reviewSchema = z.object({
  orderNumber: z.string().min(4).max(64),
  phoneLast4: z.string().length(4),
  productId: z.string().min(1).max(36),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(8, "Ulasan minimal 8 karakter").max(800),
});

export async function POST(request: NextRequest) {
  const rl = checkRateLimit(`review:${getClientIp(request)}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak pengiriman ulasan. Coba lagi sebentar." },
      { status: 429 },
    );
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { error: "Database belum terkonfigurasi." },
      { status: 503 },
    );
  }

  const raw = await request.json().catch(() => null);
  const parsed = reviewSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data ulasan tidak valid." },
      { status: 400 },
    );
  }

  const orderNumber = parsed.data.orderNumber.trim().toUpperCase();
  const phoneLast4 = parsed.data.phoneLast4.replace(/\D/g, "").slice(-4);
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

  if (order.customerPhone.replace(/\D/g, "").slice(-4) !== phoneLast4) {
    return NextResponse.json(
      { error: "Verifikasi 4 digit terakhir nomor HP gagal." },
      { status: 403 },
    );
  }

  if (order.paymentStatus !== "paid" || order.status !== "delivered") {
    return NextResponse.json(
      {
        error:
          "Ulasan terverifikasi hanya dapat dikirim setelah pesanan selesai diterima.",
      },
      { status: 400 },
    );
  }

  const [matchedItem] = await db
    .select()
    .from(orderItems)
    .where(
      and(
        eq(orderItems.orderId, order.id),
        eq(orderItems.productId, parsed.data.productId),
      ),
    )
    .limit(1);

  if (!matchedItem) {
    return NextResponse.json(
      { error: "Produk tersebut tidak termasuk dalam pesanan ini." },
      { status: 400 },
    );
  }

  const existing = await db
    .select({ id: productReviews.id })
    .from(productReviews)
    .where(
      and(
        eq(productReviews.orderId, order.id),
        eq(productReviews.productId, parsed.data.productId),
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    return NextResponse.json(
      { error: "Anda sudah menulis ulasan untuk produk ini." },
      { status: 409 },
    );
  }

  const courierLabel = order.courierCode
    ? `${order.courierCode.toUpperCase()}${order.courierService ? ` (${order.courierService})` : ""}`
    : null;

  await db.insert(productReviews).values({
    productId: parsed.data.productId,
    orderId: order.id,
    orderNumber: order.orderNumber,
    reviewerName: order.customerName,
    reviewerCity: order.shippingAddress.city,
    courierLabel,
    rating: parsed.data.rating,
    comment: parsed.data.comment.trim(),
    isPublished: true,
  });

  return NextResponse.json({ ok: true });
}
