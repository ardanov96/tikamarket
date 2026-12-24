import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroEntrance } from "@/components/ui/motion-primitives";

interface HeroVideoSectionProps {
  title: string;
  ctaLabel: string;
  ctaHref: string;
  posterUrl: string;
  videoUrl: string | null;
}

export function HeroVideoSection({
  title,
  ctaLabel,
  ctaHref,
  posterUrl,
  videoUrl,
}: HeroVideoSectionProps) {
  return (
    <section className="relative w-full min-h-[500px] md:min-h-[600px] flex items-end md:items-center overflow-hidden bg-[#13261b]">
      {/* Media Layer: Video background (bila file tersedia) atau poster fallback */}
      {videoUrl ? (
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={posterUrl}
          className="absolute inset-0 h-full w-full object-cover"
        >
          <source src={videoUrl} type="video/mp4" />
        </video>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={posterUrl}
          alt={title}
          className="absolute inset-0 h-full w-full object-cover scale-[1.02]"
        />
      )}

      {/* Gradient Overlay agar teks selalu kontras & mudah dibaca */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#0e1e14]/90 via-[#0e1e14]/55 to-[#0e1e14]/35"
      />

      {/* Konten Headline */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-14 md:py-24">
        <HeroEntrance className="max-w-2xl space-y-6">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[#f4f8f4] leading-[1.12]">
            {title}
          </h1>
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
            <Link
              href={ctaHref}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#c86d2d] px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:brightness-105 transition"
            >
              {ctaLabel}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/info/pengiriman-dingin"
              className="inline-flex items-center justify-center rounded-xl border border-white/30 bg-white/10 backdrop-blur-sm px-5 py-3.5 text-sm font-medium text-white hover:bg-white/20 transition"
            >
              Info Pengiriman
            </Link>
          </div>
        </HeroEntrance>
      </div>
    </section>
  );
}
