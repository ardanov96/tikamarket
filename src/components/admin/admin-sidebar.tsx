"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  FileText,
  ShoppingBag,
  Store,
  BarChart3,
  Settings,
  ShieldAlert,
  Star,
  Tag,
  Users,
  LogOut,
  ExternalLink,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/admin", label: "Ringkasan", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Produk & Batch Panen", icon: Package },
  { href: "/admin/orders", label: "Pesanan", icon: ShoppingBag },
  { href: "/admin/customers", label: "Pelanggan (CRM)", icon: Users },
  { href: "/admin/vouchers", label: "Promo & Voucher", icon: Tag },
  { href: "/admin/claims", label: "Klaim Garansi 6 Jam", icon: ShieldAlert },
  { href: "/admin/reviews", label: "Ulasan Pembeli", icon: Star },
  { href: "/admin/channels", label: "Paxel Market", icon: Store },
  { href: "/admin/cms", label: "Konten & Banner", icon: FileText },
  { href: "/admin/analytics", label: "Analitik & Spoilage", icon: BarChart3 },
  { href: "/admin/settings", label: "Pengaturan Kebun", icon: Settings },
];

export function AdminSidebar({ userName }: { userName?: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="w-full lg:w-64 shrink-0 bg-[#163d28] text-[#f4f8f4] flex flex-col justify-between">
      <div>
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-2.5 font-bold text-base">
            <BrandLogo className="h-7 w-7" />
            <span>Tika Farms Admin</span>
          </Link>
        </div>

        <nav className="p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition",
                  active
                    ? "bg-[#286044] text-white"
                    : "text-[#d5e3da] hover:bg-white/10",
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-white/10 space-y-3 text-xs">
        {userName && (
          <div className="text-[#c5d6ca]">
            Masuk sebagai <strong className="text-white block">{userName}</strong>
          </div>
        )}
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Storefront
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-red-500/80 transition cursor-pointer"
            title="Keluar"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </div>
    </aside>
  );
}
