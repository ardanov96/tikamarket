import { and, eq, isNull } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { products, restockAlerts } from "@/db/schema";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { parseRestockContact } from "@/lib/restock";

const schema = z.object({
  productId: z.string().min(1).max(36),
  contact: z.string().min(5).max(191),
});

export async function POST(request: NextRequest) {
  const rl = checkRateLimit(`restock:${getClientIp(request)}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba lagi sebentar." },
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
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Data kontak tidak valid." },
      { status: 400 },
    );
  }

  const contactInfo = parseRestockContact(parsed.data.contact);
  if (!contactInfo.valid) {
    return NextResponse.json({ error: contactInfo.error }, { status: 400 });
  }

  const db = getDb();
  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, parsed.data.productId))
    .limit(1);

  if (!product) {
    return NextResponse.json(
      { error: "Produk tidak ditemukan." },
      { status: 404 },
    );
  }

  const existing = await db
    .select({ id: restockAlerts.id })
    .from(restockAlerts)
    .where(
      and(
        eq(restockAlerts.productId, product.id),
        eq(restockAlerts.contact, contactInfo.normalizedContact),
        isNull(restockAlerts.notifiedAt),
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    return NextResponse.json({
      ok: true,
      alreadyRegistered: true,
      message: "Kontak Anda sudah terdaftar untuk notifikasi panen berikutnya.",
    });
  }

  await db.insert(restockAlerts).values({
    productId: product.id,
    productSlug: product.slug,
    productName: product.name,
    contact: contactInfo.normalizedContact,
    channel: contactInfo.channel,
  });

  return NextResponse.json({
    ok: true,
    alreadyRegistered: false,
    message:
      "Tercatat! Kami akan mengabari Anda segera setelah panen baru tersedia.",
  });
}
