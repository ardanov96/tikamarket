import type { Metadata } from "next";
import { MotionProvider } from "@/components/providers/motion-provider";
import { AnalyticsScripts } from "@/components/seo/analytics-scripts";
import { getSiteUrl, toAbsoluteUrl } from "@/lib/seo";
import "./globals.css";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Tika Farms — Hasil Perkebunan Segar Pupuan, Bali",
    template: "%s | Tika Farms Pupuan Bali",
  },
  description:
    "Belanja buah segar, durian Kane, manggis organik, sayur dataran tinggi, rempah, kakao, dan kopi robusta langsung dari petani Pupuan, Bali. Kirim Instant Bali dan Paxel berpendingin ke seluruh Indonesia.",
  keywords: [
    "hasil kebun pupuan bali",
    "manggis organik pupuan",
    "durian kane pupuan",
    "kopi robusta pupuan",
    "buah segar bali kirim luar kota",
    "paxel frozen bali",
  ],
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": `${siteUrl}/feed.xml`,
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: siteUrl,
    siteName: "Tika Farms",
    title: "Tika Farms — Hasil Perkebunan Segar Pupuan, Bali",
    description:
      "Buah, sayur organik, rempah, dan kopi pilihan langsung dari petani mitra Pupuan, Tabanan, Bali. Kirim Instant Bali dan Paxel Cold-Chain nasional.",
    images: [
      {
        url: toAbsoluteUrl("/images/hero-pupuan.jpg"),
        width: 1200,
        height: 630,
        alt: "Kebun dataran tinggi Pupuan, Tabanan, Bali — Tika Farms",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tika Farms — Hasil Perkebunan Segar Pupuan, Bali",
    description:
      "Hasil kebun Pupuan dipetik segar sesuai pesanan. Kirim Instant Bali dan Paxel berpendingin nasional.",
    images: [toAbsoluteUrl("/images/hero-pupuan.jpg")],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased">
        <MotionProvider>{children}</MotionProvider>
        <AnalyticsScripts />
      </body>
    </html>
  );
}
