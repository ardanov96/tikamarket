import type { Metadata } from "next";
import { StoreNavbar } from "@/components/layout/store-navbar";
import { StoreFooter } from "@/components/layout/store-footer";
import { CheckoutClient } from "@/components/checkout/checkout-client";

export const metadata: Metadata = {
  title: "Checkout Pesanan",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-10 space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#163d28]">
            Checkout Pengiriman Segar
          </h1>
          <p className="text-xs md:text-sm text-[#3f5f4b] mt-1">
            Pilih area pengiriman Bali Instant atau Paxel Cold-Chain untuk luar kota.
          </p>
        </div>
        <CheckoutClient />
      </main>
      <StoreFooter />
    </div>
  );
}
