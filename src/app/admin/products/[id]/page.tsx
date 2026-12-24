import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { getDb } from "@/db";
import {
  inventoryBatches,
  productImages,
  products,
  productVariants,
} from "@/db/schema";
import { ProductDetailManager } from "@/components/admin/product-detail-tabs";

export const dynamic = "force-dynamic";

export default async function AdminProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!process.env.DATABASE_URL) {
    notFound();
  }

  const { id } = await params;
  const db = getDb();

  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, id))
    .limit(1);

  if (!product) {
    notFound();
  }

  const [variants, images, batches] = await Promise.all([
    db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, id)),
    db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, id))
      .orderBy(asc(productImages.position)),
    db
      .select()
      .from(inventoryBatches)
      .where(eq(inventoryBatches.productId, id))
      .orderBy(asc(inventoryBatches.expiryDate)),
  ]);

  return (
    <div className="space-y-4">
      <Link
        href="/admin/products"
        className="inline-flex items-center gap-1 text-xs font-medium text-[#3f5f4b] hover:text-[#163d28]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Kembali ke Daftar Produk
      </Link>
      <ProductDetailManager
        product={product}
        variants={variants}
        images={images}
        batches={batches}
      />
    </div>
  );
}
