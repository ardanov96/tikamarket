import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/layout/brand-logo";
import { LoginForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = {
  title: "Masuk Staf",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { callbackUrl } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center p-6 bg-[#f4f8f4]">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2.5 font-bold text-xl text-[#163d28]">
            <BrandLogo className="h-9 w-9" />
            <span>Tika Farms</span>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">Masuk Akun</h1>
          <p className="text-xs text-[#4b6b56]">
            Masuk untuk melihat riwayat pesanan, beli ulang 1-klik, atau kelola toko
          </p>
        </div>
        <Suspense fallback={<div className="text-center text-xs text-[#4b6b56]">Memuat...</div>}>
          <LoginForm callbackUrl={callbackUrl || "/akun"} />
        </Suspense>
      </div>
    </main>
  );
}
