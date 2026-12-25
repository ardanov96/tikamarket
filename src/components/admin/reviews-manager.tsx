"use client";

import { useRouter } from "next/navigation";
import { Eye, EyeOff, Star, Trash2 } from "lucide-react";
import {
  deleteReviewAction,
  toggleReviewPublishAction,
} from "@/app/admin/reviews/actions";
import { Badge } from "@/components/ui/form-controls";
import { formatDateId } from "@/lib/utils";

export interface AdminReviewRow {
  id: string;
  productName: string;
  productSlug: string;
  orderNumber: string;
  reviewerName: string;
  reviewerCity: string;
  courierLabel: string | null;
  rating: number;
  comment: string;
  isPublished: boolean;
  createdAt: Date;
}

export function ReviewsManager({ reviews }: { reviews: AdminReviewRow[] }) {
  const router = useRouter();

  if (reviews.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#c9dccd] bg-white p-10 text-center text-sm text-[#4b6b56]">
        Belum ada ulasan pembeli yang masuk.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {reviews.map((rev) => (
        <div
          key={rev.id}
          className="rounded-xl border border-[#c9dccd] bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-sm text-[#163d28]">{rev.productName}</strong>
              <Badge tone={rev.isPublished ? "success" : "neutral"}>
                {rev.isPublished ? "Tampil" : "Disembunyikan"}
              </Badge>
              <span className="inline-flex items-center gap-0.5 text-amber-500">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-3.5 h-3.5 ${
                      i < rev.rating ? "fill-amber-500" : "text-[#c5d9c9]"
                    }`}
                  />
                ))}
              </span>
            </div>
            <p className="text-[#2f4b39] leading-relaxed">{rev.comment}</p>
            <p className="text-[11px] text-[#4b6b56]">
              {rev.reviewerName} · {rev.reviewerCity}
              {rev.courierLabel ? ` · via ${rev.courierLabel}` : ""} · Order #
              {rev.orderNumber} · {formatDateId(rev.createdAt)}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                await toggleReviewPublishAction(rev.id, !rev.isPublished);
                router.refresh();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#c9dccd] px-3 py-1.5 text-xs font-medium text-[#163d28] hover:bg-[#e5f1e7] cursor-pointer"
            >
              {rev.isPublished ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" /> Sembunyikan
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" /> Tampilkan
                </>
              )}
            </button>
            <button
              type="button"
              onClick={async () => {
                await deleteReviewAction(rev.id);
                router.refresh();
              }}
              className="inline-flex items-center rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
              title="Hapus Ulasan"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
