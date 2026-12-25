import type { Metadata } from "next";
import Link from "next/link";
import { StoreNavbar } from "@/components/layout/store-navbar";
import { StoreFooter } from "@/components/layout/store-footer";
import { JsonLd } from "@/components/seo/json-ld";
import { listPublishedArticles } from "@/lib/catalog";
import { buildBlogJsonLd, buildBreadcrumbJsonLd } from "@/lib/seo";
import { formatDateId } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Blog Perkebunan Pupuan — Tips Buah Segar, Kopi & Pengiriman Dingin",
  description:
    "Panduan praktis memilih, mematangkan, dan menyimpan buah tropis Pupuan, kopi robusta Bali, rempah organik, serta tips pengiriman Paxel berpendingin.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "Blog Tika Farms — Catatan Panen & Tips Buah Segar Bali",
    description:
      "Artikel edukasi seputar panen dataran tinggi Pupuan, penyimpanan segar, dan cold-chain ke seluruh Indonesia.",
    url: "/blog",
  },
};

export default async function BlogIndexPage() {
  const articles = await listPublishedArticles();

  return (
    <div className="min-h-screen flex flex-col">
      <JsonLd data={buildBlogJsonLd(articles)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Beranda", path: "/" },
          { name: "Blog", path: "/blog" },
        ])}
      />
      <StoreNavbar />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-10 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl md:text-3xl font-bold text-[#163d28]">Blog</h1>
            <p className="text-sm text-[#3f5f4b]">
              Tips penyimpanan produk segar, jadwal panen Pupuan, dan panduan pengiriman.
            </p>
          </div>
          <a
            href="/feed.xml"
            className="text-xs font-semibold text-[#286044] hover:text-[#c86d2d] underline"
          >
            RSS Feed
          </a>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {articles.map((art) => (
            <Link
              key={art.id}
              href={`/blog/${art.slug}`}
              className="rounded-2xl border border-[#cfe0d2] bg-white overflow-hidden hover:border-[#286044] transition flex flex-col"
            >
              {art.coverImageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={art.coverImageUrl}
                  alt={art.title}
                  className="h-48 w-full object-cover bg-[#e2efe4]"
                />
              )}
              <div className="p-5 space-y-2">
                <span className="text-[11px] text-[#4b6b56]">
                  {formatDateId(art.publishedAt ?? art.createdAt)} · {art.authorName}
                </span>
                <h2 className="font-semibold text-base text-[#163d28]">
                  {art.title}
                </h2>
                {art.excerpt && (
                  <p className="text-xs text-[#3f5f4b] line-clamp-3">
                    {art.excerpt}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      </main>
      <StoreFooter />
    </div>
  );
}
