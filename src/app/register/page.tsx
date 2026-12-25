import type { Metadata } from "next";
import Link from "next/link";
import { BrandLogo } from "@/components/layout/brand-logo";
import { RegisterForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = {
  title: "Daftar Akun Staf",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6 bg-[#f4f8f4]">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2.5 font-bold text-xl text-[#163d28]">
            <BrandLogo className="h-9 w-9" />
            <span>Tika Farms</span>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">Daftar Akun</h1>
          <p className="text-xs text-[#4b6b56]">
            Simpan alamat pengiriman &amp; pantau riwayat pesanan kebun Pupuan
          </p>
        </div>
        <RegisterForm />
      </div>
    </main>
  );
}
