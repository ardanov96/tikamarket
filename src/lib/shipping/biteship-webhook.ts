import { createHmac, timingSafeEqual } from "node:crypto";

export type MappedOrderStatus = "shipped" | "delivered" | "returned" | null;

export interface ParsedBiteshipWebhook {
  externalShipmentId: string | null;
  waybillId: string | null;
  rawStatus: string;
  mappedOrderStatus: MappedOrderStatus;
  note: string;
}

export function verifyBiteshipWebhook(
  rawBody: string,
  headers: Headers,
  searchParams: URLSearchParams,
  secret: string,
): boolean {
  if (!secret) {
    return process.env.NODE_ENV !== "production";
  }

  const signature = headers.get("x-biteship-signature")?.trim();
  if (signature) {
    const expected = createHmac("sha256", secret)
      .update(rawBody)
      .digest("hex");
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(signature, "utf8");
    return a.length === b.length && timingSafeEqual(a, b);
  }

  const headerToken =
    headers.get("x-webhook-secret")?.trim() ??
    headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ??
    searchParams.get("token")?.trim() ??
    "";

  if (!headerToken) return false;
  const a = Buffer.from(secret, "utf8");
  const b = Buffer.from(headerToken, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function parseBiteshipWebhook(
  payload: Record<string, unknown>,
): ParsedBiteshipWebhook | null {
  const rawStatus = String(payload.status ?? "").toLowerCase().trim();
  const externalShipmentId = payload.order_id
    ? String(payload.order_id).trim()
    : null;
  const waybillId = payload.courier_waybill_id
    ? String(payload.courier_waybill_id).trim()
    : null;

  if (!rawStatus || (!externalShipmentId && !waybillId)) {
    return null;
  }

  let mappedOrderStatus: MappedOrderStatus = null;
  let note = `Update kurir Biteship: ${rawStatus}`;

  if (rawStatus === "picked" || rawStatus === "dropping_off") {
    mappedOrderStatus = "shipped";
    note = "Paket sudah dijemput kurir dan sedang dalam perjalanan.";
  } else if (rawStatus === "delivered") {
    mappedOrderStatus = "delivered";
    note = "Paket telah diterima oleh pembeli.";
  } else if (rawStatus === "returned" || rawStatus === "disposed") {
    mappedOrderStatus = "returned";
    note = `Paket dikembalikan kurir (${rawStatus}).`;
  } else if (
    rawStatus === "cancelled" ||
    rawStatus === "rejected" ||
    rawStatus === "courier_not_found"
  ) {
    note = `Pickup kurir dibatalkan/gagal (${rawStatus}) — admin perlu booking pickup ulang.`;
  }

  return {
    externalShipmentId,
    waybillId,
    rawStatus,
    mappedOrderStatus,
    note,
  };
}
