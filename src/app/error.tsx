"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <main className="min-h-screen bg-[#f4f8f4] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full rounded-2xl border border-[#cfe0d2] bg-white p-6 sm:p-8 text-center space-y-4">
        <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
          Gangguan Sementara
        </span>
        <h1 className="text-xl font-bold text-[#163d28]">
          Terjadi kesalahan saat memuat halaman
        </h1>
        <p className="text-xs sm:text-sm text-[#3f5f4b] leading-relaxed">
          Silakan coba muat ulang halaman. Jika kendala terus berlanjut, hubungi layanan pelanggan kami melalui WhatsApp.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Button type="button" variant="harvest" onClick={() => reset()}>
            Coba Lagi
          </Button>
          <Link
            href="/"
            className="inline-flex min-h-9 items-center rounded-lg border border-[#bfd4c3] bg-white px-4 py-2 text-sm font-medium text-[#163d28] hover:bg-[#e6f0e8]"
          >
            Ke Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
