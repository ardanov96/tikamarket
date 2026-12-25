"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FreshnessClaim } from "@/db/schema";
import { reviewClaimAction } from "@/app/admin/claims/actions";
import {
  CLAIM_ISSUE_LABELS,
  CLAIM_RESOLUTION_LABELS,
  CLAIM_STATUS_LABELS,
} from "@/lib/labels";
import { formatDateId, formatRupiah } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge, FieldLabel, Input, SelectInput } from "@/components/ui/form-controls";

function ClaimRow({ claim }: { claim: FreshnessClaim }) {
  const router = useRouter();
  const [status, setStatus] = useState<
    "approved_refund" | "approved_reship" | "rejected"
  >(
    claim.requestedResolution === "reship"
      ? "approved_reship"
      : "approved_refund",
  );
  const [refundAmountIdr, setRefundAmountIdr] = useState(
    String(claim.refundAmountIdr || 0),
  );
  const [adminNotes, setAdminNotes] = useState(claim.adminNotes ?? "");
  const [saving, setSaving] = useState(false);

  async function handleReview(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await reviewClaimAction({
        claimId: claim.id,
        status,
        refundAmountIdr: Number(refundAmountIdr) || 0,
        adminNotes,
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e6efe7] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Link
              href={`/admin/orders/${claim.orderId}`}
              className="font-mono font-bold text-sm text-[#163d28] hover:text-[#c86d2d]"
            >
              #{claim.orderNumber}
            </Link>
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
          <p className="text-xs text-[#4b6b56] mt-0.5">
            {claim.customerName} ({claim.customerPhone}) · Diajukan{" "}
            {formatDateId(claim.createdAt)}
          </p>
        </div>
        <div className="text-xs text-right">
          <span className="font-semibold text-[#163d28] block">
            {CLAIM_ISSUE_LABELS[claim.issueType] ?? claim.issueType}
          </span>
          <span className="text-[#4b6b56]">
            Permintaan:{" "}
            {CLAIM_RESOLUTION_LABELS[claim.requestedResolution] ??
              claim.requestedResolution}
          </span>
        </div>
      </div>

      <div className="grid md:grid-cols-12 gap-4 items-start">
        <div className="md:col-span-7 space-y-2 text-xs text-[#2f4b39]">
          <p className="leading-relaxed bg-[#f4f8f4] p-3 rounded-lg border border-[#dce8de]">
            {claim.description}
          </p>
          {claim.refundAmountIdr > 0 && (
            <p className="font-semibold text-emerald-700">
              Refund Disetujui: {formatRupiah(claim.refundAmountIdr)}
            </p>
          )}
          {claim.reviewedBy && (
            <p className="text-[11px] text-[#4b6b56]">
              Ditinjau oleh {claim.reviewedBy}
              {claim.reviewedAt ? ` pada ${formatDateId(claim.reviewedAt)}` : ""}
            </p>
          )}
        </div>

        <div className="md:col-span-5">
          {claim.evidenceUrl ? (
            <a href={claim.evidenceUrl} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={claim.evidenceUrl}
                alt={`Bukti klaim #${claim.orderNumber}`}
                className="h-36 w-full object-cover rounded-lg border border-[#cfe0d2] bg-[#e2efe4]"
              />
            </a>
          ) : (
            <div className="h-24 rounded-lg border border-dashed border-[#cfe0d2] bg-[#f4f8f4] flex items-center justify-center text-xs text-[#4b6b56]">
              Tidak ada foto bukti dilampirkan
            </div>
          )}
        </div>
      </div>

      {claim.status === "pending" && (
        <form
          onSubmit={handleReview}
          className="grid sm:grid-cols-12 gap-3 items-end border-t border-[#e6efe7] pt-3"
        >
          <div className="sm:col-span-3">
            <FieldLabel>Keputusan</FieldLabel>
            <SelectInput
              value={status}
              onChange={(e) =>
                setStatus(
                  e.target.value as
                    | "approved_refund"
                    | "approved_reship"
                    | "rejected",
                )
              }
            >
              <option value="approved_refund">Setujui Refund</option>
              <option value="approved_reship">Setujui Kirim Ulang</option>
              <option value="rejected">Tolak Klaim</option>
            </SelectInput>
          </div>
          <div className="sm:col-span-3">
            <FieldLabel>Nominal Refund (Rp)</FieldLabel>
            <Input
              type="number"
              min={0}
              disabled={status !== "approved_refund"}
              value={refundAmountIdr}
              onChange={(e) => setRefundAmountIdr(e.target.value)}
            />
          </div>
          <div className="sm:col-span-4">
            <FieldLabel>Catatan untuk Customer</FieldLabel>
            <Input
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Dana dikembalikan via transfer / resi pengganti..."
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={saving} className="w-full">
              {saving ? "..." : "Proses"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

export function ClaimsManager({ initialClaims }: { initialClaims: FreshnessClaim[] }) {
  if (initialClaims.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#c9dccd] bg-white p-10 text-center text-sm text-[#4b6b56]">
        Belum ada pengajuan klaim garansi kesegaran 6 jam dari pelanggan.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {initialClaims.map((claim) => (
        <ClaimRow key={claim.id} claim={claim} />
      ))}
    </div>
  );
}
