import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { StoreNavbar } from "@/components/layout/store-navbar";
import { StoreFooter } from "@/components/layout/store-footer";
import { ProductDetailClient } from "@/components/catalog/product-detail-client";
import { ProductCard } from "@/components/catalog/product-card";
import { JsonLd } from "@/components/seo/json-ld";
import {
  getPublicProductBySlug,
  listProductReviews,
  listPublicProducts,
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

  const [reviews, { items: allProducts }] = await Promise.all([
    listProductReviews(item.product.id, item.product.slug),
    listPublicProducts(),
  ]);

  const relatedProducts = allProducts
    .filter((p) => p.product.id !== item.product.id)
    .sort((a, b) => {
      const aSame = a.product.category === item.product.category ? 0 : 1;
      const bSame = b.product.category === item.product.category ? 0 : 1;
      return aSame - bSame;
    })
    .slice(0, 4);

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

        {relatedProducts.length > 0 && (
          <section className="pt-6 border-t border-[#cfe0d2] space-y-4">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-lg sm:text-xl font-bold text-[#163d28]">
                Hasil Kebun Lainnya dari Pupuan
              </h2>
              <Link
                href="/produk"
                className="text-xs font-semibold text-[#c86d2d] hover:underline shrink-0"
              >
                Semua Produk &rarr;
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {relatedProducts.map((rel) => (
                <ProductCard key={rel.product.id} item={rel} />
              ))}
            </div>
          </section>
        )}
      </main>
      <StoreFooter />
    </div>
  );
}
