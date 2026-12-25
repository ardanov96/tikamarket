"use client";

import { useState } from "react";
import { Search, Truck, CheckCircle2, ShieldAlert, Star, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Badge,
  FieldLabel,
  Input,
  SelectInput,
  Textarea,
} from "@/components/ui/form-controls";
import { formatScheduledDateLabel } from "@/lib/delivery-schedule";
import {
  CLAIM_ISSUE_LABELS,
  CLAIM_RESOLUTION_LABELS,
  CLAIM_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/labels";
import {
  buildWhatsAppUrl,
  OFFICIAL_WHATSAPP_DISPLAY,
} from "@/lib/contact";
import { formatDateId, formatRupiah } from "@/lib/utils";

interface ClaimItem {
  id: string;
  issueType: string;
  requestedResolution: string;
  description: string;
  evidenceUrl: string | null;
  status: string;
  refundAmountIdr: number;
  adminNotes: string | null;
  createdAt: string;
}

interface TrackResponse {
  order: {
    orderNumber: string;
    customerName: string;
    city: string;
    province: string;
    courierCode: string | null;
    courierService: string | null;
    trackingNumber: string | null;
    scheduledDeliveryDate: string | null;
    voucherCode: string | null;
    discountIdr: number;
    totalIdr: number;
    status: string;
    paymentStatus: string;
    orderedAt: string;
  };
  items: Array<{
    id: string;
    productId: string | null;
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
  claims: ClaimItem[];
  reviewedProductIds: string[];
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

  // State form klaim garansi 6 jam
  const [showClaimForm, setShowClaimForm] = useState(false);
  const [issueType, setIssueType] = useState("damaged");
  const [requestedResolution, setRequestedResolution] = useState("refund");
  const [claimDescription, setClaimDescription] = useState("");
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimSuccess, setClaimSuccess] = useState<string | null>(null);

  // State form ulasan terverifikasi
  const [reviewProductId, setReviewProductId] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewMessage, setReviewMessage] = useState<string | null>(null);

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!result) return;
    const unreviewed = result.items.filter(
      (i) => i.productId && !result.reviewedProductIds.includes(i.productId),
    );
    const targetProductId = reviewProductId || unreviewed[0]?.productId || "";
    if (!targetProductId) return;

    setReviewSubmitting(true);
    setReviewMessage(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber: result.order.orderNumber,
          phoneLast4: phoneLast4.trim(),
          productId: targetProductId,
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setReviewMessage(data.error ?? "Gagal mengirim ulasan.");
        return;
      }
      setResult({
        ...result,
        reviewedProductIds: [...result.reviewedProductIds, targetProductId],
      });
      setReviewProductId("");
      setReviewComment("");
      setReviewRating(5);
      setReviewMessage("Terima kasih! Ulasan terverifikasi Anda sudah tampil di halaman produk.");
    } catch {
      setReviewMessage("Koneksi gagal saat mengirim ulasan.");
    } finally {
      setReviewSubmitting(false);
    }
  }

  async function handleClaimSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!result) return;
    setClaimSubmitting(true);
    setClaimError(null);
    setClaimSuccess(null);

    try {
      const fd = new FormData();
      fd.set("orderNumber", result.order.orderNumber);
      fd.set("phoneLast4", phoneLast4.trim());
      fd.set("issueType", issueType);
      fd.set("requestedResolution", requestedResolution);
      fd.set("description", claimDescription.trim());
      if (evidenceFile) {
        fd.set("evidence", evidenceFile);
      }

      const res = await fetch("/api/claims", { method: "POST", body: fd });
      const data = (await res.json()) as {
        ok?: boolean;
        claim?: ClaimItem;
        error?: string;
      };
      if (!res.ok || !data.claim) {
        setClaimError(data.error ?? "Gagal mengirim klaim garansi.");
        return;
      }

      setResult({
        ...result,
        claims: [data.claim, ...result.claims],
      });
      setShowClaimForm(false);
      setClaimDescription("");
      setEvidenceFile(null);
      setClaimSuccess("Klaim garansi kesegaran berhasil dikirim dan akan segera ditinjau tim kami.");
    } catch {
      setClaimError("Gagal menghubungi server saat mengirim klaim.");
    } finally {
      setClaimSubmitting(false);
    }
  }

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
              {result.order.scheduledDeliveryDate && (
                <p>
                  Jadwal Kirim:{" "}
                  <strong>
                    {formatScheduledDateLabel(result.order.scheduledDeliveryDate) ??
                      result.order.scheduledDeliveryDate}
                  </strong>
                </p>
              )}
              <p>Total: {formatRupiah(result.order.totalIdr)}</p>
              <p className="pt-1">
                <a
                  href={`/invoice/${result.order.orderNumber}?phoneLast4=${encodeURIComponent(phoneLast4.trim())}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-[#163d28] underline hover:text-[#c86d2d]"
                >
                  Lihat / Cetak Invoice Resmi &rarr;
                </a>
              </p>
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

          <div className="rounded-xl bg-[#f4f8f4] border border-[#d2e3d5] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-[#163d28] flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-[#c86d2d]" />
                  Garansi Kesegaran 6 Jam
                </p>
                <p className="text-[11px] text-[#3f5f4b]">
                  Produk segar/beku tiba rusak atau tidak dingin? Ajukan klaim langsung maksimal 6 jam setelah paket diterima.
                </p>
              </div>
              {result.order.paymentStatus === "paid" &&
                ["shipped", "delivered"].includes(result.order.status) &&
                !result.claims.some((c) => c.status === "pending") && (
                  <Button
                    type="button"
                    size="sm"
                    variant="harvest"
                    onClick={() => setShowClaimForm((v) => !v)}
                  >
                    {showClaimForm ? "Tutup Form" : "Ajukan Klaim"}
                  </Button>
                )}
            </div>

            {claimSuccess && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">
                {claimSuccess}
              </div>
            )}

            {showClaimForm && (
              <form
                onSubmit={handleClaimSubmit}
                className="space-y-3 border-t border-[#cfe0d2] pt-3"
              >
                {claimError && (
                  <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                    {claimError}
                  </div>
                )}
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <FieldLabel>Jenis Kendala</FieldLabel>
                    <SelectInput
                      value={issueType}
                      onChange={(e) => setIssueType(e.target.value)}
                    >
                      {Object.entries(CLAIM_ISSUE_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </SelectInput>
                  </div>
                  <div>
                    <FieldLabel>Solusi yang Diinginkan</FieldLabel>
                    <SelectInput
                      value={requestedResolution}
                      onChange={(e) => setRequestedResolution(e.target.value)}
                    >
                      {Object.entries(CLAIM_RESOLUTION_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </SelectInput>
                  </div>
                </div>
                <div>
                  <FieldLabel>Ceritakan Kondisi Produk / Paket *</FieldLabel>
                  <Textarea
                    required
                    minLength={10}
                    rows={3}
                    value={claimDescription}
                    onChange={(e) => setClaimDescription(e.target.value)}
                    placeholder="Contoh: Es gel mencair dan kemasan durian terbuka saat kurir tiba pukul 14:15..."
                  />
                </div>
                <div>
                  <FieldLabel>Foto Bukti Kondisi Paket (JPG/PNG/WEBP, maks 4MB)</FieldLabel>
                  <label className="flex items-center gap-2 rounded-lg border border-dashed border-[#bfd4c3] bg-white px-3 py-2 text-xs text-[#3f5f4b] cursor-pointer hover:border-[#286044]">
                    <Upload className="w-4 h-4 shrink-0 text-[#286044]" />
                    <span className="truncate">
                      {evidenceFile ? evidenceFile.name : "Pilih foto kondisi produk / unboxing"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) =>
                        setEvidenceFile(e.target.files?.[0] ?? null)
                      }
                    />
                  </label>
                </div>
                <Button type="submit" disabled={claimSubmitting}>
                  {claimSubmitting ? "Mengirim Klaim..." : "Kirim Pengajuan Klaim"}
                </Button>
              </form>
            )}

            {result.claims.length > 0 && (
              <div className="space-y-2 border-t border-[#cfe0d2] pt-3">
                <p className="text-xs font-semibold text-[#163d28]">
                  Riwayat Pengajuan Klaim
                </p>
                {result.claims.map((claim) => (
                  <div
                    key={claim.id}
                    className="rounded-lg border border-[#cfe0d2] bg-white p-3 text-xs space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#163d28]">
                        {CLAIM_ISSUE_LABELS[claim.issueType] ?? claim.issueType}
                      </span>
                      <Badge
                        tone={
                          claim.status.startsWith("approved")
                            ? "success"
                            : claim.status === "rejected"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {CLAIM_STATUS_LABELS[claim.status] ?? claim.status}
                      </Badge>
                    </div>
                    <p className="text-[#3f5f4b]">{claim.description}</p>
                    {claim.refundAmountIdr > 0 && (
                      <p className="font-medium text-emerald-800">
                        Refund Disetujui: {formatRupiah(claim.refundAmountIdr)}
                      </p>
                    )}
                    {claim.adminNotes && (
                      <p className="text-[#4b6b56] italic">
                        Catatan Admin: {claim.adminNotes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {result.order.paymentStatus === "paid" &&
            result.order.status === "delivered" && (
              <div className="rounded-xl bg-[#f4f8f4] border border-[#d2e3d5] p-4 space-y-3">
                <p className="text-xs font-bold text-[#163d28] flex items-center gap-1.5">
                  <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  Tulis Ulasan Pembeli Terverifikasi
                </p>
                {reviewMessage && (
                  <div className="rounded-lg bg-white border border-[#cfe0d2] px-3 py-2 text-xs text-[#163d28]">
                    {reviewMessage}
                  </div>
                )}
                {(() => {
                  const unreviewed = result.items.filter(
                    (i) =>
                      i.productId &&
                      !result.reviewedProductIds.includes(i.productId),
                  );
                  if (unreviewed.length === 0) {
                    return (
                      <p className="text-xs text-[#3f5f4b]">
                        Semua produk pada pesanan ini sudah Anda ulas. Terima kasih telah berbagi pengalaman!
                      </p>
                    );
                  }
                  const activeProductId =
                    reviewProductId || unreviewed[0]?.productId || "";
                  return (
                    <form onSubmit={handleReviewSubmit} className="space-y-3">
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                          <FieldLabel>Pilih Produk</FieldLabel>
                          <SelectInput
                            value={activeProductId}
                            onChange={(e) => setReviewProductId(e.target.value)}
                          >
                            {unreviewed.map((item) => (
                              <option
                                key={item.id}
                                value={item.productId ?? ""}
                              >
                                {item.productName}
                              </option>
                            ))}
                          </SelectInput>
                        </div>
                        <div>
                          <FieldLabel>Rating Kesegaran</FieldLabel>
                          <SelectInput
                            value={String(reviewRating)}
                            onChange={(e) =>
                              setReviewRating(Number(e.target.value))
                            }
                          >
                            <option value="5">★★★★★ (5/5 — Sangat Segar)</option>
                            <option value="4">★★★★☆ (4/5 — Bagus)</option>
                            <option value="3">★★★☆☆ (3/5 — Cukup)</option>
                            <option value="2">★★☆☆☆ (2/5 — Kurang)</option>
                            <option value="1">★☆☆☆☆ (1/5 — Mengecewakan)</option>
                          </SelectInput>
                        </div>
                      </div>
                      <div>
                        <FieldLabel>Ceritakan Kondisi &amp; Rasa Produk</FieldLabel>
                        <Textarea
                          required
                          minLength={8}
                          rows={2}
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="Contoh: Buah manggis tiba dingin, kulit masih segar, dan manis merata..."
                        />
                      </div>
                      <Button type="submit" disabled={reviewSubmitting}>
                        {reviewSubmitting ? "Mengirim..." : "Kirim Ulasan"}
                      </Button>
                    </form>
                  );
                })()}
              </div>
            )}
        </div>
      )}
    </div>
  );
}
