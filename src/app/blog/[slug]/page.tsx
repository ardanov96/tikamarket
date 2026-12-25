import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { StoreNavbar } from "@/components/layout/store-navbar";
import { StoreFooter } from "@/components/layout/store-footer";
import { RichEditorialContent } from "@/components/content/rich-text";
import { JsonLd } from "@/components/seo/json-ld";
import {
  getPublicArticleBySlug,
  listPublishedArticles,
} from "@/lib/catalog";
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  toAbsoluteUrl,
} from "@/lib/seo";
import { formatDateId } from "@/lib/utils";

export const dynamic = "force-dynamic";

const DUPLICATE_SLUG_REDIRECTS: Record<string, string> = {
  "kenapa-pengiriman-dingin-penting-untuk-buah-bali":
    "/blog/pengiriman-dingin-untuk-buah-segar-pupuan",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (DUPLICATE_SLUG_REDIRECTS[slug]) {
    permanentRedirect(DUPLICATE_SLUG_REDIRECTS[slug]);
  }
  const article = await getPublicArticleBySlug(slug);
  if (!article) {
    return {
      title: "Artikel Tidak Ditemukan",
      robots: { index: false, follow: false },
    };
  }

  const description = article.excerpt ?? article.content.slice(0, 155);
  const coverImage = article.coverImageUrl || "/images/hero-pupuan.jpg";

  return {
    title: article.title,
    description,
    alternates: { canonical: `/blog/${article.slug}` },
    openGraph: {
      type: "article",
      title: article.title,
      description,
      url: `/blog/${article.slug}`,
      publishedTime: (article.publishedAt ?? article.createdAt).toISOString(),
      modifiedTime: article.updatedAt.toISOString(),
      authors: [article.authorName || "Tim Tika Farms"],
      images: [
        {
          url: toAbsoluteUrl(coverImage),
          alt: article.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description,
      images: [toAbsoluteUrl(coverImage)],
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (DUPLICATE_SLUG_REDIRECTS[slug]) {
    permanentRedirect(DUPLICATE_SLUG_REDIRECTS[slug]);
  }
  const [article, allArticles] = await Promise.all([
    getPublicArticleBySlug(slug),
    listPublishedArticles(),
  ]);

  if (!article) {
    notFound();
  }

  const relatedArticles = allArticles
    .filter((a) => a.slug !== article.slug)
    .slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col">
      <JsonLd data={buildArticleJsonLd(article)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Beranda", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: article.title, path: `/blog/${article.slug}` },
        ])}
      />
      <StoreNavbar />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-10 space-y-6">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3f5f4b] hover:text-[#163d28]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Kembali ke Blog
        </Link>
        <article className="rounded-2xl border border-[#cfe0d2] bg-white overflow-hidden">
          {article.coverImageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={article.coverImageUrl}
              alt={`${article.title} — Kebun Pupuan Bali`}
              className="w-full max-h-80 object-cover bg-[#e2efe4]"
            />
          )}
          <div className="p-6 md:p-10 space-y-5">
            <p className="text-xs text-[#4b6b56]">
              {article.authorName} ·{" "}
              <time
                dateTime={(article.publishedAt ?? article.createdAt).toISOString()}
              >
                {formatDateId(article.publishedAt ?? article.createdAt)}
              </time>
            </p>
            <h1 className="text-2xl md:text-3xl font-bold text-[#163d28] leading-tight">
              {article.title}
            </h1>
            <RichEditorialContent content={article.content} />

            <div className="mt-6 rounded-xl border border-[#cfe0d2] bg-[#f4f8f4] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#163d28]">
                  Siap mencicipi hasil panen Pupuan langsung dari kebun?
                </p>
                <p className="text-xs text-[#3f5f4b]">
                  Tersedia pengiriman Instant Bali &amp; Paxel berpendingin ke luar kota.
                </p>
              </div>
              <Link
                href="/produk"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#c86d2d] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-95 transition"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                Belanja Katalog
              </Link>
            </div>
          </div>
        </article>

        {relatedArticles.length > 0 && (
          <section className="pt-4 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold text-[#163d28]">
                Artikel Kebun Pupuan Lainnya
              </h2>
              <Link
                href="/blog"
                className="text-xs font-semibold text-[#c86d2d] hover:underline"
              >
                Semua Blog &rarr;
              </Link>
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              {relatedArticles.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/blog/${rel.slug}`}
                  className="rounded-xl border border-[#cfe0d2] bg-white overflow-hidden hover:border-[#286044] transition flex flex-col"
                >
                  {rel.coverImageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={rel.coverImageUrl}
                      alt={rel.title}
                      className="h-32 w-full object-cover bg-[#e2efe4]"
                    />
                  )}
                  <div className="p-3.5 space-y-1">
                    <span className="text-[10px] text-[#4b6b56]">
                      {formatDateId(rel.publishedAt ?? rel.createdAt)}
                    </span>
                    <h3 className="font-semibold text-xs text-[#163d28] line-clamp-2">
                      {rel.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
      <StoreFooter />
    </div>
  );
}
