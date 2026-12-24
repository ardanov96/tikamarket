import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { StoreNavbar } from "@/components/layout/store-navbar";
import { StoreFooter } from "@/components/layout/store-footer";
import { TentangPupuanView } from "@/components/info/tentang-pupuan-view";
import { RichEditorialContent } from "@/components/content/rich-text";
import { JsonLd } from "@/components/seo/json-ld";
import { HeroEntrance } from "@/components/ui/motion-primitives";
import { getPublicPageBySlug } from "@/lib/catalog";
import { buildBreadcrumbJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPublicPageBySlug(slug);
  if (!page) {
    return {
      title: "Halaman Tidak Ditemukan",
      robots: { index: false, follow: false },
    };
  }
  const description = page.metaDescription ?? page.content.slice(0, 155);
  return {
    title: page.title,
    description,
    alternates: { canonical: `/info/${page.slug}` },
    openGraph: {
      type: "website",
      title: `${page.title} | Tika Fresh`,
      description,
      url: `/info/${page.slug}`,
    },
  };
}

export default async function InfoCmsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await getPublicPageBySlug(slug);

  if (!page) {
    notFound();
  }

  return (
    <div className="min-h-screen flex flex-col">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Beranda", path: "/" },
          { name: page.title, path: `/info/${page.slug}` },
        ])}
      />
      <StoreNavbar />
      <main className="flex-1">
        {slug === "tentang-pupuan" ? (
          <TentangPupuanView title={page.title} cmsContent={page.content} />
        ) : (
          <div className="mx-auto w-full max-w-3xl px-4 py-10 space-y-6">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3f5f4b] hover:text-[#163d28]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Beranda
            </Link>
            <HeroEntrance>
              <article className="rounded-2xl border border-[#cfe0d2] bg-white p-6 md:p-10 space-y-5">
                <h1 className="text-2xl md:text-3xl font-bold text-[#163d28]">
                  {page.title}
                </h1>
                <RichEditorialContent content={page.content} />
                <div className="pt-4 border-t border-[#dfece1] flex flex-wrap gap-3">
                  <Link
                    href="/produk"
                    className="rounded-xl bg-[#c86d2d] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 transition"
                  >
                    Lihat Katalog
                  </Link>
                  <Link
                    href="/lacak"
                    className="rounded-xl border border-[#bfd4c3] px-4 py-2 text-xs font-medium text-[#163d28] hover:bg-[#e2efe4] transition"
                  >
                    Lacak Pesanan
                  </Link>
                </div>
              </article>
            </HeroEntrance>
          </div>
        )}
      </main>
      <StoreFooter />
    </div>
  );
}
