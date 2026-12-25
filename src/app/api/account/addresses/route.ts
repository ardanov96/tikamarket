import { and, desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { customerAddresses } from "@/db/schema";
import { getSession } from "@/lib/auth";

const addressSchema = z.object({
  label: z.string().min(2, "Label alamat minimal 2 karakter").max(64),
  recipientName: z.string().min(2, "Nama penerima wajib diisi").max(191),
  recipientPhone: z.string().min(8, "Nomor HP wajib diisi").max(32),
  address: z.string().min(5, "Alamat lengkap wajib diisi").max(300),
  district: z.string().max(120).optional(),
  city: z.string().min(2, "Kota wajib diisi").max(120),
  province: z.string().min(2, "Provinsi wajib diisi").max(120),
  postalCode: z.string().min(5, "Kode pos minimal 5 digit").max(16),
});

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = addressSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data alamat tidak valid." },
      { status: 400 },
    );
  }

  const db = getDb();
  const id = crypto.randomUUID();
  await db.insert(customerAddresses).values({
    id,
    userId: session.user.id,
    label: parsed.data.label.trim(),
    recipientName: parsed.data.recipientName.trim(),
    recipientPhone: parsed.data.recipientPhone.trim(),
    address: parsed.data.address.trim(),
    district: parsed.data.district?.trim() || null,
    city: parsed.data.city.trim(),
    province: parsed.data.province.trim(),
    postalCode: parsed.data.postalCode.trim(),
  });

  const rows = await db
    .select()
    .from(customerAddresses)
    .where(eq(customerAddresses.userId, session.user.id))
    .orderBy(desc(customerAddresses.createdAt));

  return NextResponse.json({ ok: true, addresses: rows });
}

export async function DELETE(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID alamat wajib diisi." }, { status: 400 });
  }

  const db = getDb();
  await db
    .delete(customerAddresses)
    .where(
      and(
        eq(customerAddresses.id, id),
        eq(customerAddresses.userId, session.user.id),
      ),
    );

  return NextResponse.json({ ok: true });
}
