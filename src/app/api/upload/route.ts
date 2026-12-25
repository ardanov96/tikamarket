import { unlink } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { ImageUploadError, validateAndStoreImage } from "@/lib/storage/upload";

const MAX_SIZE = 5 * 1024 * 1024;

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

  const safeUserId = session.user.id.replace(/[^a-zA-Z0-9_-]/g, "");
  try {
    const stored = await validateAndStoreImage({
      file: entry,
      folder: safeUserId,
      maxBytes: MAX_SIZE,
    });
    return NextResponse.json(stored);
  } catch (err) {
    if (err instanceof ImageUploadError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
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
