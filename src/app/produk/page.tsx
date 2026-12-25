import type { Metadata } from "next";
import { StoreNavbar } from "@/components/layout/store-navbar";
import { StoreFooter } from "@/components/layout/store-footer";
import { CatalogClient } from "@/components/catalog/catalog-client";
import { JsonLd } from "@/components/seo/json-ld";
import { listPublicProducts } from "@/lib/catalog";
import { buildBreadcrumbJsonLd, buildItemListJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Katalog Panen Pupuan — Buah, Sayur, Rempah & Kopi Bali",
  description:
    "Jelajahi katalog hasil kebun Pupuan, Tabanan: manggis organik, durian Kane beku, alpukat mentega, salak gula pasir, sayur organik, kakao, cengkeh, dan kopi robusta.",
  alternates: { canonical: "/produk" },
  openGraph: {
    title: "Katalog Panen Pupuan — Tika Farms Bali",
    description:
      "Buah segar, olahan beku, sayur dataran tinggi, dan kopi pilihan langsung dari petani mitra Pupuan.",
    url: "/produk",
  },
};

export default async function ProdukCatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const [{ items }, { q, category }] = await Promise.all([
    listPublicProducts(),
    searchParams,
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <JsonLd data={buildItemListJsonLd(items)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Beranda", path: "/" },
          { name: "Katalog Panen", path: "/produk" },
        ])}
      />
      <StoreNavbar />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-10 space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl md:text-3xl font-bold text-[#163d28]">
            Katalog Panen Pupuan
          </h1>
          <p className="text-sm text-[#3f5f4b]">
            Buah segar, olahan beku, dan kopi pilihan langsung dari petani mitra di Pupuan, Bali.
          </p>
        </div>

        <CatalogClient
          items={items}
          initialQuery={q ?? ""}
          initialCategory={category || "all"}
        />
      </main>
      <StoreFooter />
    </div>
  );
}
