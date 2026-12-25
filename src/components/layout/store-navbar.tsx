"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Menu, ShoppingBag, User, X } from "lucide-react";
import { useCartStore } from "@/store/cart";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { BrandLogo } from "@/components/layout/brand-logo";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/produk", label: "Katalog" },
  { href: "/blog", label: "Blog" },
  { href: "/info/tentang-pupuan", label: "Kebun Pupuan" },
  { href: "/info/pengiriman-dingin", label: "Pengiriman" },
  { href: "/lacak", label: "Lacak Pesanan" },
];

export function StoreNavbar() {
  const pathname = usePathname();
  const { items, openCart } = useCartStore();
  const [mounted, setMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#cfe0d2] bg-[#eef5ef]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-bold text-lg tracking-tight text-[#163d28]"
          >
            <BrandLogo className="h-8 w-8" />
            <span>Tika Farms</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {NAV_LINKS.map((link) => {
              const active = pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "py-1 transition",
                    active
                      ? "text-[#163d28] font-semibold border-b-2 border-[#286044]"
                      : "text-[#466350] hover:text-[#163d28]",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/akun"
              aria-label="Akun & Riwayat Pesanan"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#bfd4c3] bg-white px-3 py-2 text-xs font-medium text-[#163d28] hover:bg-[#e5f0e7] transition"
            >
              <User className="h-4 w-4 text-[#286044]" />
              <span>Akun</span>
            </Link>

            <button
              type="button"
              onClick={openCart}
              className="relative inline-flex items-center gap-2 rounded-xl border border-[#bfd4c3] bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#163d28] hover:bg-[#e5f0e7] transition cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4 text-[#286044]" />
              <span className="hidden sm:inline">Keranjang</span>
              {mounted && totalCount > 0 && (
                <motion.span
                  key={totalCount}
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 450, damping: 24 }}
                  className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#c86d2d] px-1.5 text-[11px] font-bold text-white"
                >
                  {totalCount}
                </motion.span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Menu"
              className="md:hidden rounded-xl border border-[#bfd4c3] bg-white p-2 text-[#163d28] cursor-pointer"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav className="md:hidden border-t border-[#cfe0d2] bg-[#eef5ef] px-4 py-3 flex flex-col gap-1 text-sm font-medium text-[#163d28]">
            {NAV_LINKS.map((link) => {
              const active = pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "py-2.5 px-3 rounded-lg transition",
                    active
                      ? "bg-[#dceadf] font-semibold text-[#163d28]"
                      : "text-[#2c523c] hover:bg-[#dceadf]/60",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            <Link
              href="/akun"
              onClick={() => setMobileOpen(false)}
              className={cn(
                "py-2.5 px-3 rounded-lg transition flex items-center gap-2",
                pathname.startsWith("/akun")
                  ? "bg-[#dceadf] font-semibold text-[#163d28]"
                  : "text-[#2c523c] hover:bg-[#dceadf]/60",
              )}
            >
              <User className="h-4 w-4" />
              <span>Akun &amp; Riwayat Pesanan</span>
            </Link>
          </nav>
        )}
      </header>
      <CartDrawer />
    </>
  );
}
