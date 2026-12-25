import { existsSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, ShieldCheck, Truck } from "lucide-react";
import { StoreNavbar } from "@/components/layout/store-navbar";
import { StoreFooter } from "@/components/layout/store-footer";
import { HeroVideoSection } from "@/components/home/hero-video-section";
import { ProductCard } from "@/components/catalog/product-card";
import { JsonLd } from "@/components/seo/json-ld";
import { OrganicFadeIn } from "@/components/ui/motion-primitives";
import { getHomeCmsData, listPublicProducts } from "@/lib/catalog";
import { HOME_FAQS } from "@/lib/faq";
import {
  buildFaqJsonLd,
  buildStoreJsonLd,
  buildWebSiteJsonLd,
} from "@/lib/seo";
import { getStoreSettings } from "@/lib/settings";
import { formatDateId } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

function resolveHeroMedia(bannerImageUrl?: string): {
  posterUrl: string;
  videoUrl: string | null;
} {
  const defaultPoster = "/images/hero-pupuan.jpg";
  const envVideo = process.env.NEXT_PUBLIC_HERO_VIDEO_URL?.trim();
  const isBannerVideo = Boolean(
    bannerImageUrl && /\.(mp4|webm)$/i.test(bannerImageUrl),
  );

  if (envVideo) {
    return {
      posterUrl: isBannerVideo ? defaultPoster : bannerImageUrl || defaultPoster,
      videoUrl: envVideo,
    };
  }

  if (isBannerVideo && bannerImageUrl) {
    return {
      posterUrl: defaultPoster,
      videoUrl: bannerImageUrl,
    };
  }

  const videoCandidates = ["hero-bg.mp4", "hero-pupuan.mp4"];
  const foundVideo = videoCandidates.find((file) =>
    existsSync(path.join(process.cwd(), "public", "videos", file)),
  );

  return {
    posterUrl: bannerImageUrl || defaultPoster,
    videoUrl: foundVideo ? `/videos/${foundVideo}` : null,
  };
}

export default async function HomePage() {
  const [{ banners, articles }, { items: products }, storeSettings] =
    await Promise.all([
      getHomeCmsData(),
      listPublicProducts(),
      getStoreSettings(),
    ]);

  const hero = banners.find((b) => b.position === "hero") ?? banners[0];
  const { posterUrl, videoUrl } = resolveHeroMedia(hero?.imageUrl);
  const featured = products.slice(0, 4);

  return (
    <div className="min-h-screen flex flex-col">
      <JsonLd data={buildStoreJsonLd()} />
      <JsonLd data={buildWebSiteJsonLd()} />
      <JsonLd data={buildFaqJsonLd(HOME_FAQS)} />
      {storeSettings.announcementText && (
        <div className="bg-[#163d28] px-4 py-2 text-center text-xs font-medium text-[#e5f1e7]">
          {storeSettings.announcementText}
        </div>
      )}
      <StoreNavbar />

      <main className="flex-1">
        <HeroVideoSection
          title={
            hero?.title ?? "Hasil Kebun Pupuan, Dipetik Segar Sesuai Pesanan."
          }
          ctaLabel={hero?.ctaLabel || "Belanja Panen"}
          ctaHref={hero?.ctaHref || "/produk"}
          posterUrl={posterUrl}
          videoUrl={videoUrl}
        />

        {/* Strip Info Pengiriman Minimalis */}
        <section className="border-b border-[#cfe0d2] bg-white">
          <div className="mx-auto max-w-6xl px-4 py-6 grid sm:grid-cols-3 gap-6 text-xs text-[#3f5f4b]">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e5f1e7] text-[#163d28]">
                <MapPin className="h-4 w-4 text-[#c86d2d]" />
              </div>
              <div>
                <strong className="block text-sm text-[#163d28] mb-0.5">
                  Area Bali
                </strong>
                GoSend &amp; GrabExpress Instant. Order sebelum 12:00 WITA dikirim di hari yang sama.
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e5f1e7] text-[#163d28]">
                <Truck className="h-4 w-4 text-[#286044]" />
              </div>
              <div>
                <strong className="block text-sm text-[#163d28] mb-0.5">
                  Luar Kota
                </strong>
                Paxel Same-Day, Next-Day, dan layanan berpendingin ke kota besar di Indonesia.
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e5f1e7] text-[#163d28]">
                <ShieldCheck className="h-4 w-4 text-[#286044]" />
              </div>
              <div>
                <strong className="block text-sm text-[#163d28] mb-0.5">
                  Garansi Segar
                </strong>
                Produk dingin dilengkapi thermal bag &amp; ice gel dengan jaminan klaim 6 jam.
              </div>
            </div>
          </div>
        </section>

        {/* Produk Pilihan */}
        <OrganicFadeIn>
          <section className="mx-auto max-w-6xl px-4 py-12 space-y-6">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-[#163d28]">
                  Panen Minggu Ini
                </h2>
                <p className="text-xs text-[#4b6b56] mt-1">
                  Pilihan hasil kebun siap kirim hari ini.
                </p>
              </div>
              <Link
                href="/produk"
                className="text-xs font-semibold text-[#c86d2d] hover:underline shrink-0"
              >
                Semua Produk ({products.length}) &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {featured.map((item) => (
                <ProductCard key={item.product.id} item={item} />
              ))}
            </div>
          </section>
        </OrganicFadeIn>

        {/* Blog */}
        {articles.length > 0 && (
          <OrganicFadeIn>
            <section className="border-t border-[#cfe0d2] bg-[#e8f2ea]">
              <div className="mx-auto max-w-6xl px-4 py-12 space-y-6">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="text-2xl font-bold tracking-tight text-[#163d28]">
                    Blog
                  </h2>
                  <Link
                    href="/blog"
                    className="text-xs font-semibold text-[#c86d2d] hover:underline shrink-0"
                  >
                    Semua Blog &rarr;
                  </Link>
                </div>
                <div className="grid md:grid-cols-3 gap-5">
                  {articles.slice(0, 3).map((art) => (
                    <Link
                      key={art.id}
                      href={`/blog/${art.slug}`}
                      className="group rounded-2xl border border-[#cfe0d2] bg-white overflow-hidden hover:border-[#286044] transition flex flex-col"
                    >
                      {art.coverImageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={art.coverImageUrl}
                          alt={art.title}
                          className="h-44 w-full object-cover bg-[#e2efe4] group-hover:scale-[1.02] transition duration-300"
                        />
                      )}
                      <div className="p-4 space-y-1.5">
                        <span className="text-[11px] text-[#4b6b56]">
                          {formatDateId(art.publishedAt ?? art.createdAt)}
                        </span>
                        <h3 className="font-semibold text-sm text-[#163d28] group-hover:text-[#c86d2d] transition">
                          {art.title}
                        </h3>
                        {art.excerpt && (
                          <p className="text-xs text-[#3f5f4b] line-clamp-2">
                            {art.excerpt}
                          </p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          </OrganicFadeIn>
        )}

        {/* FAQ Pengiriman & Kesegaran (SEO FAQPage + Jawaban Cepat Pembeli) */}
        <OrganicFadeIn>
          <section className="mx-auto max-w-6xl px-4 py-12 space-y-6">
            <div className="max-w-2xl space-y-1">
              <h2 className="text-2xl font-bold tracking-tight text-[#163d28]">
                Pertanyaan Umum Pengiriman &amp; Kesegaran
              </h2>
              <p className="text-xs sm:text-sm text-[#4b6b56]">
                Informasi singkat mengenai kirim luar kota Paxel, kemasan dingin, dan garansi kesegaran 6 jam.
              </p>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {HOME_FAQS.map((faq) => (
                <details
                  key={faq.question}
                  className="group rounded-2xl border border-[#cfe0d2] bg-white p-5 space-y-2 open:border-[#286044]"
                >
                  <summary className="cursor-pointer list-none font-semibold text-sm text-[#163d28] flex items-start justify-between gap-3">
                    <span>{faq.question}</span>
                    <span className="shrink-0 text-[#c86d2d] font-bold group-open:rotate-45 transition-transform">
                      +
                    </span>
                  </summary>
                  <p className="pt-2 text-xs text-[#3f5f4b] leading-relaxed border-t border-[#e6efe7]">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        </OrganicFadeIn>
      </main>

      <StoreFooter />
    </div>
  );
}
