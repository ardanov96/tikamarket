"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { MapPin, MessageCircle } from "lucide-react";
import {
  HeroEntrance,
  OrganicFadeIn,
  OrganicStagger,
  OrganicStaggerItem,
} from "@/components/ui/motion-primitives";
import { buildWhatsAppUrl } from "@/lib/contact";
import { Button } from "@/components/ui/button";
import { FieldLabel, Input, SelectInput } from "@/components/ui/form-controls";
import { cn } from "@/lib/utils";

type SeasonStatus = "Panen Puncak" | "Musiman" | "Sepanjang Tahun";

interface HarvestItem {
  name: string;
  slug: string;
  image: string;
  seasonStatus: SeasonStatus;
  peakMonths: string;
  storageInfo: string;
  characterNote: string;
}

const HARVEST_CALENDAR: HarvestItem[] = [
  {
    name: "Manggis Organik Pupuan",
    slug: "manggis-organik-pupuan-grade-a",
    image: "/images/manggis-pupuan.jpg",
    seasonStatus: "Panen Puncak",
    peakMonths: "Desember – Maret",
    storageInfo: "Dingin (Chiller) · 6 hari",
    characterNote: "Kulit mulus, daging putih tebal, rasa manis segar.",
  },
  {
    name: "Durian Kane Kupas Beku",
    slug: "durian-kane-pupuan-kupas-beku",
    image: "/images/durian-pupuan.jpg",
    seasonStatus: "Musiman",
    peakMonths: "November – Februari",
    storageInfo: "Beku (Frozen) · 14 hari",
    characterNote: "Matang pohon, dibekukan cepat agar aroma tetap legit.",
  },
  {
    name: "Salak Gula Pasir Bali",
    slug: "salak-gula-pasir-bali-pupuan",
    image: "/images/salak-pupuan.jpg",
    seasonStatus: "Panen Puncak",
    peakMonths: "Desember – April",
    storageInfo: "Suhu Ruang · 8 hari",
    characterNote: "Tekstur renyah, manis bersih tanpa rasa sepat.",
  },
  {
    name: "Alpukat Mentega Pupuan",
    slug: "alpukat-mentega-pupuan-segar",
    image: "/images/alpukat-pupuan.jpg",
    seasonStatus: "Sepanjang Tahun",
    peakMonths: "Tersedia rutin mingguan",
    storageInfo: "Suhu Ruang · 7 hari",
    characterNote: "Dipetik tua pohon; matang merata 2–3 hari di suhu ruang.",
  },
  {
    name: "Paket Sayur Organik",
    slug: "paket-sayur-organik-dataran-tinggi-pupuan",
    image: "/images/sayur-pupuan.jpg",
    seasonStatus: "Sepanjang Tahun",
    peakMonths: "Panen pagi terjadwal",
    storageInfo: "Dingin (Chiller) · 4 hari",
    characterNote: "Sayur daun & umbi dataran tinggi bebas pestisida sintetis.",
  },
  {
    name: "Kopi Robusta Pupuan",
    slug: "kopi-robusta-pupuan-fresh-roast-250g",
    image: "/images/kopi-pupuan.jpg",
    seasonStatus: "Sepanjang Tahun",
    peakMonths: "Petik merah Mei–Agu · Sangrai mingguan",
    storageInfo: "Suhu Ruang · 180 hari",
    characterNote: "Ketinggian 700 mdpl dengan catatan cokelat gelap & karamel.",
  },
  {
    name: "Biji Kakao Fermentasi",
    slug: "biji-kakao-fermentasi-pupuan-500g",
    image: "/images/kakao-pupuan.jpg",
    seasonStatus: "Sepanjang Tahun",
    peakMonths: "Fermentasi 5 hari berkala",
    storageInfo: "Suhu Ruang · 180 hari",
    characterNote: "Biji kakao kering aromatik untuk cokelat artisan.",
  },
  {
    name: "Cengkeh & Rimpang Segar",
    slug: "jahe-merah-segar-pupuan-500g",
    image: "/images/jahe-pupuan.jpg",
    seasonStatus: "Sepanjang Tahun",
    peakMonths: "Tersedia sepanjang tahun",
    storageInfo: "Suhu Ruang · 14–365 hari",
    characterNote: "Jahe merah, kunyit organik, dan bunga cengkeh kering.",
  },
];

const SEASON_FILTERS: Array<"Semua" | SeasonStatus> = [
  "Semua",
  "Panen Puncak",
  "Musiman",
  "Sepanjang Tahun",
];

// Terinspirasi dari profil spesifikasi lahan & infrastruktur agrikultur Tanigate
const AGRONOMY_SPECS = [
  {
    label: "Titik Geografis",
    value: "Kec. Pupuan, Tabanan",
    detail: "Koordinat -8.3167, 115.0167 (Bali Tengah-Barat)",
  },
  {
    label: "Elevasi & Iklim",
    value: "500 – 900 mdpl",
    detail: "Suhu sejuk 19–26°C dengan kelembapan pegunungan",
  },
  {
    label: "Tanah & Pengairan",
    value: "Andosol Vulkanik",
    detail: "Irigasi mata air lereng alami & sistem agroforestri",
  },
  {
    label: "Keterlusuran Batch",
    value: "Kode Panen Harian",
    detail: "Setiap batch dicatat tanggal petik & batas segarnya",
  },
];

// Klaster produksi & asal komoditas (traceability)
const PRODUCTION_CLUSTERS = [
  {
    zone: "Zona Bawah (500–650 mdpl)",
    title: "Klaster Buah Tropis",
    commodities: "Manggis Organik, Durian Kane, Salak Gula Pasir, Alpukat Mentega",
    practice:
      "Tumbuh di lereng berteras dengan penaung alami; dipetik saat matang pohon tanpa karbit.",
  },
  {
    zone: "Zona Menengah (650–800 mdpl)",
    title: "Klaster Kopi, Kakao & Rempah",
    commodities: "Kopi Robusta Pupuan, Kakao Fermentasi, Bunga Cengkeh",
    practice:
      "Petik merah selektif dan penjemuran di para-para bersih agar bebas debu dan jamur.",
  },
  {
    zone: "Zona Atas (800–900 mdpl)",
    title: "Klaster Sayur & Rimpang",
    commodities: "Paket Sayur Organik, Jahe Merah, Kunyit Segar",
    practice:
      "Budidaya dengan kompos kebun dan panen pagi hari sebelum suhu udara meningkat.",
  },
];

const JOURNEY_STEPS = [
  {
    step: "01",
    title: "Panen Pagi Sesuai Batch",
    desc: "Hasil kebun dipetik bertahap mengikuti kebutuhan batch agar tidak menumpuk di gudang.",
  },
  {
    step: "02",
    title: "Sortir & Pra-Pendinginan",
    desc: "Buah dan sayur diseleksi mutunya, lalu diturunkan suhunya sebelum masuk ruang kemas.",
  },
  {
    step: "03",
    title: "Kemas Thermal & Ice Gel",
    desc: "Item dingin dan beku dilapisi thermal bag serta ice gel sesuai estimasi durasi perjalanan.",
  },
  {
    step: "04",
    title: "Tiba Segar dengan Garansi",
    desc: "Area Bali diantar GoSend/Grab pada hari yang sama; luar kota via Paxel berpendingin.",
  },
];

export function TentangPupuanView({
  title,
  cmsContent,
}: {
  title: string;
  cmsContent: string;
}) {
  const [seasonFilter, setSeasonFilter] =
    useState<"Semua" | SeasonStatus>("Semua");

  // Form permintaan volume / pasokan B2B (terinspirasi fitur trade volume Tanigate)
  const [b2bCommodity, setB2bCommodity] = useState("Manggis Organik Pupuan");
  const [b2bVolumeKg, setB2bVolumeKg] = useState("20");
  const [b2bFrequency, setB2bFrequency] = useState("Mingguan");
  const [b2bCity, setB2bCity] = useState("Denpasar / Badung");
  const [b2bBusiness, setB2bBusiness] = useState("");

  const visibleCalendar =
    seasonFilter === "Semua"
      ? HARVEST_CALENDAR
      : HARVEST_CALENDAR.filter((item) => item.seasonStatus === seasonFilter);

  const b2bWhatsAppMessage = [
    "Halo Tika Fresh, saya ingin mengajukan permintaan pasokan volume khusus dari Kebun Pupuan:",
    `- Komoditas: ${b2bCommodity}`,
    `- Estimasi Volume: ${b2bVolumeKg} kg (${b2bFrequency})`,
    `- Kota Pengiriman: ${b2bCity}`,
    b2bBusiness ? `- Nama Usaha/Pembeli: ${b2bBusiness}` : null,
    "",
    "Mohon informasi ketersediaan panen dan penawaran harganya. Terima kasih.",
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <div className="space-y-14 pb-16">
      {/* 1. Header Halaman Simpel (jelas membedakan dari Hero Video Homepage) */}
      <section className="border-b border-[#cfe0d2] bg-[#e5f1e7]">
        <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
          <HeroEntrance className="max-w-3xl space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4b6b56]">
              <Link href="/" className="hover:text-[#163d28]">
                Beranda
              </Link>
              <span>/</span>
              <span className="font-medium text-[#163d28]">Kebun Pupuan</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-[#163d28]">
              {title}
            </h1>
            <p className="text-sm md:text-base text-[#344d3c] leading-relaxed whitespace-pre-line">
              {cmsContent}
            </p>
          </HeroEntrance>
        </div>
      </section>

      {/* 2. Spesifikasi Lahan & Agronomi (ala Transparansi Lahan Tanigate) */}
      <section className="mx-auto max-w-6xl px-4 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-[#163d28]">
              Profil Lahan &amp; Spesifikasi Kebun
            </h2>
            <p className="text-sm text-[#3f5f4b]">
              Data kondisi geografis dan pengelolaan kebun mitra di Kecamatan Pupuan.
            </p>
          </div>
          <a
            href="https://maps.google.com/?q=-8.3167,115.0167"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#c86d2d] hover:underline"
          >
            <MapPin className="w-3.5 h-3.5" />
            Lihat Titik Pupuan di Google Maps
          </a>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-[#c9dccd] bg-[#e2efe4]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/hero-pupuan.jpg"
              alt="Kebun dataran tinggi Pupuan, Tabanan, Bali"
              className="h-full min-h-[240px] w-full object-cover"
            />
          </div>

          <OrganicStagger className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
            {AGRONOMY_SPECS.map((spec) => (
              <OrganicStaggerItem
                key={spec.label}
                className="rounded-2xl border border-[#cfe0d2] bg-white p-5 space-y-1.5"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4b6b56]">
                  {spec.label}
                </p>
                <p className="text-lg font-bold text-[#163d28]">{spec.value}</p>
                <p className="text-xs text-[#3f5f4b] leading-relaxed">
                  {spec.detail}
                </p>
              </OrganicStaggerItem>
            ))}
          </OrganicStagger>
        </div>
      </section>

      {/* 3. Klaster Produksi & Keterlusuran Asal Komoditas */}
      <section className="mx-auto max-w-6xl px-4 space-y-6">
        <OrganicFadeIn className="max-w-2xl space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-[#163d28]">
            Klaster Produksi Berdasarkan Ketinggian
          </h2>
          <p className="text-sm text-[#3f5f4b]">
            Setiap kelompok komoditas ditanam pada ketinggian idealnya di lereng Pupuan untuk menjaga mutu hasil panen.
          </p>
        </OrganicFadeIn>

        <OrganicStagger className="grid md:grid-cols-3 gap-4">
          {PRODUCTION_CLUSTERS.map((cluster) => (
            <OrganicStaggerItem
              key={cluster.title}
              className="rounded-2xl border border-[#cfe0d2] bg-white p-5 space-y-2.5"
            >
              <span className="inline-block rounded-full bg-[#e2efe4] px-2.5 py-0.5 text-[11px] font-semibold text-[#163d28]">
                {cluster.zone}
              </span>
              <h3 className="font-bold text-base text-[#163d28]">
                {cluster.title}
              </h3>
              <p className="text-xs font-medium text-[#c86d2d]">
                {cluster.commodities}
              </p>
              <p className="text-xs text-[#3f5f4b] leading-relaxed">
                {cluster.practice}
              </p>
            </OrganicStaggerItem>
          ))}
        </OrganicStagger>
      </section>

      {/* 4. Alur Dari Kebun ke Rumah Anda */}
      <section className="border-y border-[#cfe0d2] bg-white py-12">
        <div className="mx-auto max-w-6xl px-4 space-y-6">
          <OrganicFadeIn className="max-w-xl space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-[#163d28]">
              Dari Kebun ke Rumah Anda
            </h2>
            <p className="text-sm text-[#3f5f4b]">
              Penanganan pasca-panen terstandar agar produk segar tiba dalam kondisi terbaik.
            </p>
          </OrganicFadeIn>

          <OrganicStagger className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {JOURNEY_STEPS.map((item) => (
              <OrganicStaggerItem
                key={item.step}
                className="rounded-2xl border border-[#cfe0d2] bg-[#f4f8f4] p-5 space-y-2"
              >
                <span className="text-xs font-mono font-bold text-[#c86d2d]">
                  {item.step}
                </span>
                <h3 className="font-semibold text-sm text-[#163d28]">
                  {item.title}
                </h3>
                <p className="text-xs text-[#3f5f4b] leading-relaxed">
                  {item.desc}
                </p>
              </OrganicStaggerItem>
            ))}
          </OrganicStagger>
        </div>
      </section>

      {/* 5. Kalender Musim Panen Interaktif */}
      <section className="mx-auto max-w-6xl px-4 space-y-6">
        <OrganicFadeIn className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-[#163d28]">
              Kalender Musim Panen Pupuan
            </h2>
            <p className="text-sm text-[#3f5f4b]">
              Pantau periode panen tiap komoditas dan klik langsung untuk memesan.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-2xl sm:rounded-full border border-[#c9dccd] bg-white p-1.5 sm:p-1">
            {SEASON_FILTERS.map((filter) => {
              const active = seasonFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setSeasonFilter(filter)}
                  className={cn(
                    "relative rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer",
                    active ? "text-white" : "text-[#3f5f4b] hover:text-[#163d28]",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="harvest-season-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#163d28]"
                    />
                  )}
                  <span className="relative z-10">{filter}</span>
                </button>
              );
            })}
          </div>
        </OrganicFadeIn>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {visibleCalendar.map((item) => (
            <motion.div
              key={item.slug}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Link
                href={`/produk/${item.slug}`}
                className="group flex flex-col justify-between h-full rounded-2xl border border-[#cfe0d2] bg-white overflow-hidden hover:border-[#286044] transition"
              >
                <div>
                  <div className="aspect-[16/10] bg-[#e2efe4] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover group-hover:scale-[1.04] transition duration-500"
                    />
                  </div>
                  <div className="p-4 space-y-2">
                    <span
                      className={cn(
                        "inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                        item.seasonStatus === "Panen Puncak"
                          ? "bg-emerald-100 text-emerald-800"
                          : item.seasonStatus === "Musiman"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-[#e2efe4] text-[#163d28]",
                      )}
                    >
                      {item.seasonStatus}
                    </span>
                    <h3 className="font-semibold text-sm text-[#163d28] group-hover:text-[#c86d2d]">
                      {item.name}
                    </h3>
                    <p className="text-xs text-[#3f5f4b] leading-relaxed">
                      {item.characterNote}
                    </p>
                  </div>
                </div>
                <div className="px-4 pb-4 pt-2 border-t border-[#e5f1e7] text-[11px] text-[#4b6b56] space-y-0.5">
                  <p>
                    <strong className="text-[#163d28]">Musim:</strong>{" "}
                    {item.peakMonths}
                  </p>
                  <p>{item.storageInfo}</p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 6. Permintaan Pasokan & Volume Khusus (ala Trade/Bulk Request Tanigate) */}
      <section className="mx-auto max-w-6xl px-4">
        <OrganicFadeIn className="rounded-2xl border border-[#c9dccd] bg-white p-4 sm:p-6 md:p-8 grid lg:grid-cols-12 gap-6 sm:gap-8 items-center">
          <div className="lg:col-span-5 space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#c86d2d]">
              Pasokan Rutin &amp; Partai
            </p>
            <h2 className="text-2xl font-bold text-[#163d28]">
              Butuh Pasokan Rutin untuk Kafe, Restoran, atau Reseller?
            </h2>
            <p className="text-xs md:text-sm text-[#3f5f4b] leading-relaxed">
              Selain pembelian eceran di katalog, kami melayani pemesanan volume khusus langsung dari petani mitra Pupuan untuk kebutuhan usaha di Bali maupun luar kota.
            </p>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-3 bg-[#f4f8f4] p-4 sm:p-5 rounded-xl border border-[#d2e3d5]">
            <div>
              <FieldLabel>Komoditas</FieldLabel>
              <SelectInput
                value={b2bCommodity}
                onChange={(e) => setB2bCommodity(e.target.value)}
              >
                {HARVEST_CALENDAR.map((h) => (
                  <option key={h.slug} value={h.name}>
                    {h.name}
                  </option>
                ))}
              </SelectInput>
            </div>
            <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5">
              <div>
                <FieldLabel>Volume (Kg)</FieldLabel>
                <Input
                  type="number"
                  min={5}
                  value={b2bVolumeKg}
                  onChange={(e) => setB2bVolumeKg(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Frekuensi</FieldLabel>
                <SelectInput
                  value={b2bFrequency}
                  onChange={(e) => setB2bFrequency(e.target.value)}
                >
                  <option value="Sekali Kirim">Sekali Kirim</option>
                  <option value="Mingguan">Mingguan</option>
                  <option value="Bulanan">Bulanan</option>
                </SelectInput>
              </div>
            </div>
            <div>
              <FieldLabel>Kota Tujuan</FieldLabel>
              <Input
                value={b2bCity}
                onChange={(e) => setB2bCity(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Nama Usaha / Restoran (opsional)</FieldLabel>
              <Input
                value={b2bBusiness}
                onChange={(e) => setB2bBusiness(e.target.value)}
                placeholder="Contoh: Kafe Kopi Senja"
              />
            </div>
            <div className="sm:col-span-2 pt-1">
              <Button
                type="button"
                variant="whatsapp"
                size="lg"
                className="w-full"
                onClick={() => {
                  window.open(
                    buildWhatsAppUrl(b2bWhatsAppMessage),
                    "_blank",
                    "noreferrer",
                  );
                }}
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                Ajukan Penawaran via WhatsApp
              </Button>
            </div>
          </div>
        </OrganicFadeIn>
      </section>
    </div>
  );
}
