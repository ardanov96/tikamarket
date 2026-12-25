import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { vouchers } from "@/db/schema";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { evaluateVoucherDiscount, normalizeVoucherCode } from "@/lib/vouchers";

const schema = z.object({
  code: z.string().min(2).max(48),
  subtotalIdr: z.number().int().nonnegative(),
  shippingCostIdr: z.number().int().nonnegative().default(0),
});

export async function POST(request: NextRequest) {
  const rl = checkRateLimit(`voucher:${getClientIp(request)}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan cek voucher." },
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
      { error: "Masukkan kode voucher yang valid." },
      { status: 400 },
    );
  }

  const code = normalizeVoucherCode(parsed.data.code);
  const db = getDb();
  const [voucher] = await db
    .select()
    .from(vouchers)
    .where(eq(vouchers.code, code))
    .limit(1);

  if (!voucher) {
    return NextResponse.json(
      { error: `Kode voucher "${code}" tidak ditemukan.` },
      { status: 404 },
    );
  }

  const result = evaluateVoucherDiscount(voucher, {
    subtotalIdr: parsed.data.subtotalIdr,
    shippingCostIdr: parsed.data.shippingCostIdr,
  });

  if (!result.valid) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({
    valid: true,
    code: result.code,
    description: result.label,
    discountType: voucher.discountType,
    discountIdr: result.discountIdr,
  });
}
