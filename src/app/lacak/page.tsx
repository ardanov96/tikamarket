import type { Metadata } from "next";
import { StoreNavbar } from "@/components/layout/store-navbar";
import { StoreFooter } from "@/components/layout/store-footer";
import { TrackOrderClient } from "@/components/checkout/track-order-client";

export const metadata: Metadata = {
  title: "Lacak Pesanan",
  description:
    "Pantau status pengemasan dan nomor resi pengiriman GoSend, GrabExpress, atau Paxel Tika Fresh.",
  robots: { index: false, follow: true },
};

export default async function LacakPesananPage({
  searchParams,
}: {
  searchParams: Promise<{ orderNumber?: string }>;
}) {
  const { orderNumber } = await searchParams;

  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-10 space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#163d28]">
            Lacak Pesanan Tika Fresh
          </h1>
          <p className="text-xs md:text-sm text-[#3f5f4b] mt-1">
            Masukkan nomor order dan 4 digit terakhir nomor WhatsApp/HP Anda untuk melihat status pengiriman.
          </p>
        </div>
        <TrackOrderClient initialOrderNumber={orderNumber ?? ""} />
      </main>
      <StoreFooter />
    </div>
  );
}
