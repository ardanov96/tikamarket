import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { productReviews, products } from "@/db/schema";
import {
  ReviewsManager,
  type AdminReviewRow,
} from "@/components/admin/reviews-manager";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const db = getDb();
  const rows: AdminReviewRow[] = await db
    .select({
      id: productReviews.id,
      productName: products.name,
      productSlug: products.slug,
      orderNumber: productReviews.orderNumber,
      reviewerName: productReviews.reviewerName,
      reviewerCity: productReviews.reviewerCity,
      courierLabel: productReviews.courierLabel,
      rating: productReviews.rating,
      comment: productReviews.comment,
      isPublished: productReviews.isPublished,
      createdAt: productReviews.createdAt,
    })
    .from(productReviews)
    .innerJoin(products, eq(productReviews.productId, products.id))
    .orderBy(desc(productReviews.createdAt));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Ulasan Pembeli Terverifikasi
        </h1>
        <p className="text-sm text-[#3f5f4b]">
          Moderasi rating dan testimoni kesegaran dari pembeli setelah paket tiba.
        </p>
      </div>
      <ReviewsManager reviews={rows} />
    </div>
  );
}
