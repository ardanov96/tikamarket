import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export const ALLOWED_IMAGE_MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_INLINE_DATA_URI_BYTES = 512 * 1024;

export function hasMatchingImageMagicBytes(
  mime: string,
  bytes: Uint8Array,
): boolean {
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

export class ImageUploadError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function validateAndStoreImage(options: {
  file: File;
  folder: string;
  maxBytes: number;
  filenamePrefix?: string;
  allowDataUriFallback?: boolean;
}): Promise<{ url: string; key: string }> {
  const { file, folder, maxBytes, filenamePrefix, allowDataUriFallback } =
    options;

  const ext = ALLOWED_IMAGE_MIME_EXT[file.type];
  if (!ext) {
    throw new ImageUploadError(
      `Tipe file harus ${Object.keys(ALLOWED_IMAGE_MIME_EXT).join(", ")}`,
      415,
    );
  }

  if (file.size > maxBytes) {
    throw new ImageUploadError(
      `Ukuran maksimal ${Math.round(maxBytes / 1024 / 1024)}MB`,
      413,
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!hasMatchingImageMagicBytes(file.type, bytes.subarray(0, 12))) {
    throw new ImageUploadError(
      "Konten file tidak sesuai dengan tipe gambar",
      415,
    );
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (cloudName && apiKey && apiSecret) {
    return uploadToCloudinary({
      bytes,
      mime: file.type,
      ext,
      folder: `tika-farms/${folder}`,
      cloudName,
      apiKey,
      apiSecret,
    });
  }

  const safeFolder = folder.replace(/[^a-zA-Z0-9_/-]/g, "");
  const safePrefix = filenamePrefix
    ? `${filenamePrefix.replace(/[^a-zA-Z0-9_-]/g, "")}-`
    : "";
  const fileName = `${safePrefix}${Date.now()}-${crypto.randomUUID()}.${ext}`;
  const relativeKey = path.posix.join(safeFolder, fileName);

  try {
    const uploadDir = path.join(process.cwd(), "public", "uploads", safeFolder);
    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, fileName), bytes);
    const baseUrl = (process.env.UPLOAD_BASE_URL ?? "/uploads").replace(
      /\/$/,
      "",
    );
    return { url: `${baseUrl}/${relativeKey}`, key: relativeKey };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "EROFS" || code === "EACCES" || code === "EPERM") {
      if (allowDataUriFallback && bytes.byteLength <= MAX_INLINE_DATA_URI_BYTES) {
        const b64 = Buffer.from(bytes).toString("base64");
        return {
          url: `data:${file.type};base64,${b64}`,
          key: relativeKey,
        };
      }
      throw new ImageUploadError(
        "Server serverless bersifat read-only. Tempel URL gambar eksternal atau aktifkan CLOUDINARY_* di Environment Variables.",
        400,
      );
    }
    throw err;
  }
}

async function uploadToCloudinary(params: {
  bytes: Uint8Array;
  mime: string;
  ext: string;
  folder: string;
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}): Promise<{ url: string; key: string }> {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signatureBase = `folder=${params.folder}&timestamp=${timestamp}${params.apiSecret}`;
  const signature = createHash("sha1").update(signatureBase).digest("hex");

  const body = new FormData();
  const blobBytes = new Uint8Array(params.bytes);
  body.append(
    "file",
    new Blob([blobBytes], { type: params.mime }),
    `upload.${params.ext}`,
  );
  body.append("api_key", params.apiKey);
  body.append("timestamp", timestamp);
  body.append("folder", params.folder);
  body.append("signature", signature);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${params.cloudName}/image/upload`,
    { method: "POST", body },
  );
  const data = (await res.json()) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };
  if (!res.ok || !data.secure_url || !data.public_id) {
    throw new ImageUploadError(
      data.error?.message || "Upload ke Cloudinary gagal.",
      502,
    );
  }
  return { url: data.secure_url, key: data.public_id };
}
