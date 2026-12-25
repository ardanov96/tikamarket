import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { and, desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { freshnessClaims, orders } from "@/db/schema";
import { CLAIM_ISSUE_LABELS, CLAIM_RESOLUTION_LABELS } from "@/lib/labels";
import { notifyOwnerAlert } from "@/lib/notifications/owner-alert";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const ALLOWED_MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_EVIDENCE_BYTES = 4 * 1024 * 1024;

function hasMatchingMagicBytes(mime: string, bytes: Uint8Array): boolean {
  if (mime === "image/jpeg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mime === "image/png") {
    return bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  }
  if (mime === "image/webp") {
    return (
      bytes.length >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  return false;
}

const claimFieldsSchema = z.object({
  orderNumber: z.string().min(4).max(64),
  phoneLast4: z.string().length(4),
  issueType: z.enum(["damaged", "melted_not_cold", "rotten", "missing_item", "other"]),
  requestedResolution: z.enum(["refund", "reship", "voucher"]),
  description: z.string().min(10, "Jelaskan kendala minimal 10 karakter").max(1000),
});

export async function POST(request: NextRequest) {
  const rl = checkRateLimit(`claim:${getClientIp(request)}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak pengajuan klaim. Coba lagi sebentar." },
      { status: 429 },
    );
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { error: "Database belum terkonfigurasi" },
      { status: 503 },
    );
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Format form tidak valid" }, { status: 400 });
  }

  const parsed = claimFieldsSchema.safeParse({
    orderNumber: String(formData.get("orderNumber") ?? "").trim().toUpperCase(),
    phoneLast4: String(formData.get("phoneLast4") ?? "").replace(/\D/g, "").slice(-4),
    issueType: String(formData.get("issueType") ?? "damaged"),
    requestedResolution: String(formData.get("requestedResolution") ?? "refund"),
    description: String(formData.get("description") ?? "").trim(),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data klaim tidak lengkap" },
      { status: 400 },
    );
  }

  const db = getDb();
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, parsed.data.orderNumber))
    .limit(1);

  if (!order) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  }

  const digits = order.customerPhone.replace(/\D/g, "");
  if (digits.slice(-4) !== parsed.data.phoneLast4) {
    return NextResponse.json(
      { error: "Verifikasi 4 digit terakhir nomor HP gagal." },
      { status: 403 },
    );
  }

  if (order.paymentStatus !== "paid" || !["shipped", "delivered"].includes(order.status)) {
    return NextResponse.json(
      {
        error:
          "Klaim garansi kesegaran hanya dapat diajukan untuk pesanan lunas yang sudah dikirim atau diterima.",
      },
      { status: 400 },
    );
  }

  const existingPending = await db
    .select({ id: freshnessClaims.id })
    .from(freshnessClaims)
    .where(
      and(
        eq(freshnessClaims.orderId, order.id),
        eq(freshnessClaims.status, "pending"),
      ),
    )
    .limit(1);

  if (existingPending.length > 0) {
    return NextResponse.json(
      { error: "Sudah ada klaim aktif yang sedang ditinjau untuk pesanan ini." },
      { status: 409 },
    );
  }

  let evidenceUrl: string | null = null;
  const fileEntry = formData.get("evidence");
  if (fileEntry instanceof File && fileEntry.size > 0) {
    const ext = ALLOWED_MIME_EXT[fileEntry.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Foto bukti harus berformat JPG, PNG, atau WEBP." },
        { status: 415 },
      );
    }
    if (fileEntry.size > MAX_EVIDENCE_BYTES) {
      return NextResponse.json(
        { error: "Ukuran foto maksimal 4MB." },
        { status: 413 },
      );
    }
    const bytes = new Uint8Array(await fileEntry.arrayBuffer());
    if (!hasMatchingMagicBytes(fileEntry.type, bytes.subarray(0, 12))) {
      return NextResponse.json(
        { error: "File gambar tidak valid." },
        { status: 415 },
      );
    }

    const fileName = `${order.orderNumber}-${Date.now()}.${ext}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads", "claims");
    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, fileName), bytes);
    const baseUrl = (process.env.UPLOAD_BASE_URL ?? "/uploads").replace(/\/$/, "");
    evidenceUrl = `${baseUrl}/claims/${fileName}`;
  }

  const claimId = crypto.randomUUID();
  await db.insert(freshnessClaims).values({
    id: claimId,
    orderId: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerEmail: order.customerEmail,
    issueType: parsed.data.issueType,
    description: parsed.data.description,
    evidenceUrl,
    requestedResolution: parsed.data.requestedResolution,
    status: "pending",
  });

  await notifyOwnerAlert({
    title: `Klaim Garansi 6 Jam Masuk (#${order.orderNumber})`,
    lines: [
      `Pembeli: ${order.customerName} (${order.customerPhone})`,
      `Kendala: ${CLAIM_ISSUE_LABELS[parsed.data.issueType] ?? parsed.data.issueType}`,
      `Permintaan: ${CLAIM_RESOLUTION_LABELS[parsed.data.requestedResolution] ?? parsed.data.requestedResolution}`,
      `Keterangan: ${parsed.data.description}`,
    ],
    linkPath: "/admin/claims",
  }).catch(() => null);

  const [created] = await db
    .select()
    .from(freshnessClaims)
    .where(eq(freshnessClaims.id, claimId))
    .orderBy(desc(freshnessClaims.createdAt))
    .limit(1);

  return NextResponse.json({ ok: true, claim: created });
}
