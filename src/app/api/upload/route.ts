import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

const ALLOWED_MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_SIZE = 5 * 1024 * 1024;

function hasMatchingMagicBytes(mime: string, bytes: Uint8Array): boolean {
  if (mime === "image/jpeg") {
    return (
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    );
  }
  if (mime === "image/png") {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    );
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

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const entry = formData.get("file");
  if (!(entry instanceof File)) {
    return NextResponse.json({ error: "File tidak ditemukan" }, { status: 400 });
  }

  const ext = ALLOWED_MIME_EXT[entry.type];
  if (!ext) {
    return NextResponse.json(
      { error: `Tipe file harus ${Object.keys(ALLOWED_MIME_EXT).join(", ")}` },
      { status: 415 },
    );
  }

  if (entry.size > MAX_SIZE) {
    return NextResponse.json(
      { error: `Ukuran maksimal ${MAX_SIZE / 1024 / 1024}MB` },
      { status: 413 },
    );
  }

  const arrayBuffer = await entry.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  if (!hasMatchingMagicBytes(entry.type, bytes.subarray(0, 12))) {
    return NextResponse.json(
      { error: "Konten file tidak sesuai dengan tipe gambar" },
      { status: 415 },
    );
  }

  const safeUserId = session.user.id.replace(/[^a-zA-Z0-9_-]/g, "");
  const fileName = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
  const relativeKey = path.posix.join(safeUserId, fileName);
  const uploadDir = path.join(process.cwd(), "public", "uploads", safeUserId);
  const filePath = path.join(uploadDir, fileName);

  await mkdir(uploadDir, { recursive: true });
  await writeFile(filePath, bytes);

  const baseUrl = (process.env.UPLOAD_BASE_URL ?? "/uploads").replace(/\/$/, "");
  return NextResponse.json({
    url: `${baseUrl}/${relativeKey}`,
    key: relativeKey,
  });
}

export async function DELETE(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const key = new URL(request.url).searchParams.get("key");
  if (!key || key.includes("..") || key.includes("\\")) {
    return NextResponse.json({ error: "Invalid key" }, { status: 400 });
  }

  const safeUserId = session.user.id.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!key.startsWith(`${safeUserId}/`)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const targetPath = path.join(process.cwd(), "public", "uploads", key);
  try {
    await unlink(targetPath);
  } catch {
    return NextResponse.json({ error: "File tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
