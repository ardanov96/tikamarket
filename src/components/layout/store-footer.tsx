import Link from "next/link";
import { BrandLogo } from "@/components/layout/brand-logo";
import { WhatsAppStickyChat } from "@/components/layout/whatsapp-sticky-chat";

export function StoreFooter() {
  return (
    <>
      <footer className="border-t border-[#286044]/40 bg-[#163d28] text-[#dce8de]">
        <div className="mx-auto max-w-6xl px-4 py-10 grid sm:grid-cols-3 gap-8 text-xs">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5 font-bold text-base text-white">
              <BrandLogo className="h-7 w-7" />
              <span>Tika Fresh</span>
            </div>
            <p className="leading-relaxed text-[#c6dacb]">
              Kec. Pupuan, Kab. Tabanan, Bali
            </p>
            <p className="leading-relaxed text-[#a8c4af]">
              Operasional Senin–Sabtu · Batas order kirim hari yang sama pukul 12:00 WITA.
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-semibold text-sm text-white">Layanan Pelanggan</h3>
            <ul className="space-y-1.5 text-[#c6dacb]">
              <li>
                <Link href="/lacak" className="hover:text-[#f2b379] transition">
                  Cek Status &amp; Resi Pesanan
                </Link>
              </li>
              <li>
                <Link href="/info/pengiriman-dingin" className="hover:text-[#f2b379] transition">
                  Syarat Pengiriman &amp; Garansi 6 Jam
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="hover:text-[#f2b379] transition">
                  Keranjang &amp; Checkout
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-[#f2b379] transition">
                  Masuk Staf
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-semibold text-sm text-white">
              Pembayaran &amp; Kurir
            </h3>
            <p className="leading-relaxed text-[#c6dacb]">
              <strong className="text-white">Pembayaran:</strong> QRIS, Virtual Account Bank, E-Wallet, atau pesan manual via chat WhatsApp.
            </p>
            <p className="leading-relaxed text-[#c6dacb]">
              <strong className="text-white">Kurir:</strong> GoSend &amp; GrabExpress (Bali) · Paxel Same-Day / Next-Day / Frozen (Luar Kota).
            </p>
          </div>
        </div>

        <div className="border-t border-white/10 px-4 pt-4 pb-20 sm:pb-4 text-center text-[11px] text-[#a8c4af]">
          &copy; {new Date().getFullYear()} Tika Fresh · Pupuan, Bali
        </div>
      </footer>
      <WhatsAppStickyChat />
    </>
  );
}
