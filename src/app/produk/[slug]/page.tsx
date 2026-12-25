import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { StoreNavbar } from "@/components/layout/store-navbar";
import { StoreFooter } from "@/components/layout/store-footer";
import { ProductDetailClient } from "@/components/catalog/product-detail-client";
import { JsonLd } from "@/components/seo/json-ld";
import {
  getPublicProductBySlug,
  listProductReviews,
} from "@/lib/catalog";
import {
  buildBreadcrumbJsonLd,
  buildProductJsonLd,
  toAbsoluteUrl,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = await getPublicProductBySlug(slug);
  if (!item) {
    return {
      title: "Produk Tidak Ditemukan",
      robots: { index: false, follow: false },
    };
  }

  const coverUrl = item.images[0]?.url ?? "/images/manggis-pupuan.jpg";
  const description =
    item.product.description ??
    `${item.product.name} hasil kebun ${item.product.origin}.`;

  return {
    title: `${item.product.name} — Pupuan Bali`,
    description,
    alternates: { canonical: `/produk/${item.product.slug}` },
    openGraph: {
      type: "website",
      title: `${item.product.name} | Tika Farms Pupuan`,
      description,
      url: `/produk/${item.product.slug}`,
      images: [
        {
          url: toAbsoluteUrl(coverUrl),
          alt: item.images[0]?.alt ?? item.product.name,
        },
      ],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = await getPublicProductBySlug(slug);

  if (!item) {
    notFound();
  }

  const reviews = await listProductReviews(item.product.id, item.product.slug);

  return (
    <div className="min-h-screen flex flex-col">
      <JsonLd data={buildProductJsonLd(item, reviews)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Beranda", path: "/" },
          { name: "Katalog", path: "/produk" },
          { name: item.product.name, path: `/produk/${item.product.slug}` },
        ])}
      />
      <StoreNavbar />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-8 space-y-6">
        <Link
          href="/produk"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3f5f4b] hover:text-[#163d28]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Kembali ke Katalog Panen
        </Link>
        <ProductDetailClient item={item} reviews={reviews} />
      </main>
      <StoreFooter />
    </div>
  );
}
