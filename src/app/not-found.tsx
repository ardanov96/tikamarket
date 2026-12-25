import Link from "next/link";
import { StoreNavbar } from "@/components/layout/store-navbar";
import { StoreFooter } from "@/components/layout/store-footer";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />
      <main className="flex-1 mx-auto max-w-xl px-4 py-20 text-center space-y-5 flex flex-col items-center justify-center">
        <span className="rounded-full bg-[#e2efe4] px-3 py-1 text-xs font-bold text-[#163d28]">
          404 · Halaman Tidak Ditemukan
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#163d28]">
          Maaf, halaman yang Anda cari belum tersedia
        </h1>
        <p className="text-sm text-[#3f5f4b] leading-relaxed">
          Mungkin tautan produk atau artikel sudah berpindah. Silakan jelajahi katalog hasil kebun Pupuan atau kembali ke halaman utama.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/produk"
            className="rounded-xl bg-[#c86d2d] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 transition"
          >
            Lihat Katalog Panen
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-[#bfd4c3] bg-white px-5 py-2.5 text-sm font-medium text-[#163d28] hover:bg-[#e5f1e7] transition"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </main>
      <StoreFooter />
    </div>
  );
}
