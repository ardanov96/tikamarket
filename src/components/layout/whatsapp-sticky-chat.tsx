"use client";

import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/contact";
import { useCartStore } from "@/store/cart";

export function WhatsAppStickyChat() {
  const isCartOpen = useCartStore((s) => s.isOpen);

  if (isCartOpen) {
    return null;
  }

  return (
    <a
      href={buildWhatsAppUrl(
        "Halo Tika Fresh, saya ingin bertanya tentang produk atau pemesanan.",
      )}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat WhatsApp Tika Fresh"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-xs font-semibold text-white shadow-lg hover:brightness-95 active:scale-[0.98] transition print:hidden"
    >
      <MessageCircle className="h-5 w-5 fill-white text-white" />
      <span className="hidden sm:inline">Chat WhatsApp</span>
    </a>
  );
}
