"use client";

import { useState } from "react";
import { Search, Truck, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, FieldLabel, Input } from "@/components/ui/form-controls";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/labels";
import {
  buildWhatsAppUrl,
  OFFICIAL_WHATSAPP_DISPLAY,
} from "@/lib/contact";
import { formatDateId, formatRupiah } from "@/lib/utils";

interface TrackResponse {
  order: {
    orderNumber: string;
    customerName: string;
    city: string;
    province: string;
    courierCode: string | null;
    courierService: string | null;
    trackingNumber: string | null;
    totalIdr: number;
    status: string;
    paymentStatus: string;
    orderedAt: string;
  };
  items: Array<{
    id: string;
    productName: string;
    variantName: string | null;
    quantity: number;
    unitPriceIdr: number;
  }>;
  history: Array<{
    id: string;
    toStatus: string;
    reason: string | null;
    createdAt: string;
  }>;
  courierTracking: {
    trackingNumber: string;
    courierCode: string;
    status: string;
    history: Array<{ timestamp: string; status: string; note: string }>;
  } | null;
}

export function TrackOrderClient({
  initialOrderNumber = "",
}: {
  initialOrderNumber?: string;
}) {
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [phoneLast4, setPhoneLast4] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackResponse | null>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        orderNumber: orderNumber.trim(),
        phoneLast4: phoneLast4.trim(),
      });
      const res = await fetch(`/api/orders/track?${qs.toString()}`);
      const data = (await res.json()) as TrackResponse & { error?: string };
      if (!res.ok) {
        setResult(null);
        setError(data.error ?? "Pesanan tidak ditemukan.");
        return;
      }
      setResult(data);
    } catch {
      setError("Gagal menghubungi server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSearch}
        className="rounded-2xl border border-[#cfe0d2] bg-white p-6 grid sm:grid-cols-12 gap-4 items-end"
      >
        <div className="sm:col-span-6">
          <FieldLabel>Nomor Order</FieldLabel>
          <Input
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="TF-20261224-ABCD"
          />
        </div>
        <div className="sm:col-span-4">
          <FieldLabel>4 Digit Terakhir No. HP</FieldLabel>
          <Input
            required
            maxLength={4}
            value={phoneLast4}
            onChange={(e) => setPhoneLast4(e.target.value)}
            placeholder="7890"
          />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={loading} className="w-full">
            <Search className="w-4 h-4" />
            {loading ? "..." : "Lacak"}
          </Button>
        </div>
      </form>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {result && (
        <div className="rounded-2xl border border-[#cfe0d2] bg-white p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#dfece1] pb-4">
            <div>
              <p className="text-xs font-mono text-[#4b6b56]">
                #{result.order.orderNumber}
              </p>
              <h2 className="text-lg font-bold text-[#163d28]">
                {result.order.customerName} — {result.order.city},{" "}
                {result.order.province}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                tone={
                  result.order.paymentStatus === "paid"
                    ? "success"
                    : result.order.paymentStatus === "failed"
                      ? "danger"
                      : "warning"
                }
              >
                {PAYMENT_STATUS_LABELS[result.order.paymentStatus] ??
                  result.order.paymentStatus}
              </Badge>
              <Badge tone="info">
                {ORDER_STATUS_LABELS[result.order.status] ??
                  result.order.status}
              </Badge>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl bg-[#f4f8f4] p-4 space-y-1">
              <p className="font-semibold text-[#163d28] flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-[#286044]" />
                Informasi Pengiriman
              </p>
              <p>
                Kurir:{" "}
                <strong className="uppercase">
                  {result.order.courierCode ?? "-"} ({result.order.courierService ?? "-"})
                </strong>
              </p>
              <p>
                Nomor Resi:{" "}
                <strong className="font-mono">
                  {result.order.trackingNumber ?? "Menunggu pickup/input resi"}
                </strong>
              </p>
              <p>Total: {formatRupiah(result.order.totalIdr)}</p>
            </div>

            <div className="rounded-xl bg-[#f4f8f4] p-4 space-y-1">
              <p className="font-semibold text-[#163d28]">Item Pesanan</p>
              {result.items.map((item) => (
                <p key={item.id}>
                  {item.productName}{" "}
                  {item.variantName ? `(${item.variantName})` : ""} x
                  {item.quantity}
                </p>
              ))}
              <p className="pt-2">
                <a
                  href={buildWhatsAppUrl(
                    `Halo Tika Fresh, saya ingin menanyakan pesanan #${result.order.orderNumber}.`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-[#c86d2d] underline"
                >
                  Hubungi WhatsApp Resmi ({OFFICIAL_WHATSAPP_DISPLAY})
                </a>
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#163d28]">
              Riwayat Status Pesanan
            </h3>
            <ul className="space-y-2.5 text-xs">
              {result.history.map((h) => (
                <li key={h.id} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#286044] shrink-0 mt-0.5" />
                  <div>
                    <strong>
                      {ORDER_STATUS_LABELS[h.toStatus] ?? h.toStatus}
                    </strong>{" "}
                    ·{" "}
                    <span className="text-[#4b6b56]">
                      {formatDateId(h.createdAt)}
                    </span>
                    {h.reason && (
                      <p className="text-[#3f5f4b]">{h.reason}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {result.courierTracking && result.courierTracking.history.length > 0 && (
            <div className="space-y-3 border-t border-[#dfece1] pt-4">
              <h3 className="text-sm font-semibold text-[#163d28]">
                Pelacakan Kurir ({result.courierTracking.trackingNumber})
              </h3>
              <ul className="space-y-2 text-xs">
                {result.courierTracking.history.map((ev, idx) => (
                  <li key={idx} className="border-l-2 border-[#286044] pl-3">
                    <span className="font-semibold uppercase">{ev.status}</span>{" "}
                    <span className="text-[#4b6b56]">({ev.timestamp})</span>
                    {ev.note && <p className="text-[#3f5f4b]">{ev.note}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="rounded-xl bg-[#f4f8f4] border border-[#d2e3d5] px-3.5 py-2.5 text-[11px] text-[#3f5f4b]">
            <strong>Garansi Kesegaran:</strong> Jika produk segar diterima rusak atau tidak dingin, laporkan ke WhatsApp resmi kami ({OFFICIAL_WHATSAPP_DISPLAY}) maksimal 6 jam setelah paket tiba dengan foto/video unboxing.
          </p>
        </div>
      )}
    </div>
  );
}
