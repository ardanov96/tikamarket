import Link from "next/link";
import { and, eq, gt, inArray, lte, sql } from "drizzle-orm";
import {
  Package,
  FileText,
  AlertTriangle,
  Plus,
  ShoppingBag,
  ShieldAlert,
  Store,
  Tag,
} from "lucide-react";
import { getDb } from "@/db";
import {
  cmsArticles,
  cmsBanners,
  cmsPages,
  freshnessClaims,
  inventoryBatches,
  orders,
  products,
  vouchers,
} from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  let stats = {
    totalProducts: 0,
    activeBatches: 0,
    expiringSoonBatches: 0,
    cmsTotal: 0,
    activeOrders: 0,
    paxelMarketOrders: 0,
    pendingClaims: 0,
    activeVouchers: 0,
  };
  let dbReady = Boolean(process.env.DATABASE_URL);

  if (dbReady) {
    try {
      const db = getDb();
      const now = new Date();
      const twoDaysLater = new Date(Date.now() + 2 * 86400_000);

      const [
        prodRow,
        batchRow,
        expRow,
        banRow,
        pageRow,
        artRow,
        activeOrderRow,
        paxelOrderRow,
        claimRow,
        voucherRow,
      ] = await Promise.all([
        db.select({ count: sql<number>`count(*)` }).from(products),
        db
          .select({ count: sql<number>`count(*)` })
          .from(inventoryBatches)
          .where(
            and(
              gt(inventoryBatches.qtyRemaining, 0),
              gt(inventoryBatches.expiryDate, now),
            ),
          ),
        db
          .select({ count: sql<number>`count(*)` })
          .from(inventoryBatches)
          .where(
            and(
              gt(inventoryBatches.qtyRemaining, 0),
              gt(inventoryBatches.expiryDate, now),
              lte(inventoryBatches.expiryDate, twoDaysLater),
            ),
          ),
        db.select({ count: sql<number>`count(*)` }).from(cmsBanners),
        db.select({ count: sql<number>`count(*)` }).from(cmsPages),
        db.select({ count: sql<number>`count(*)` }).from(cmsArticles),
        db
          .select({ count: sql<number>`count(*)` })
          .from(orders)
          .where(inArray(orders.status, ["new", "confirmed", "packed"])),
        db
          .select({ count: sql<number>`count(*)` })
          .from(orders)
          .where(eq(orders.channelType, "paxel_market")),
        db
          .select({ count: sql<number>`count(*)` })
          .from(freshnessClaims)
          .where(eq(freshnessClaims.status, "pending")),
        db
          .select({ count: sql<number>`count(*)` })
          .from(vouchers)
          .where(eq(vouchers.isActive, true)),
      ]);

      stats = {
        totalProducts: Number(prodRow[0]?.count ?? 0),
        activeBatches: Number(batchRow[0]?.count ?? 0),
        expiringSoonBatches: Number(expRow[0]?.count ?? 0),
        cmsTotal:
          Number(banRow[0]?.count ?? 0) +
          Number(pageRow[0]?.count ?? 0) +
          Number(artRow[0]?.count ?? 0),
        activeOrders: Number(activeOrderRow[0]?.count ?? 0),
        paxelMarketOrders: Number(paxelOrderRow[0]?.count ?? 0),
        pendingClaims: Number(claimRow[0]?.count ?? 0),
        activeVouchers: Number(voucherRow[0]?.count ?? 0),
      };
    } catch {
      dbReady = false;
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Ringkasan Toko
          </h1>
          <p className="text-sm text-[#3f5f4b]">
            Pantau pesanan, stok batch panen, dan sinkronisasi Paxel Market.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#c86d2d] text-white text-xs font-semibold hover:opacity-95 transition"
          >
            <Plus className="w-4 h-4" />
            Tambah Produk Panen
          </Link>
        </div>
      </div>

      {!dbReady && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
          Database MySQL belum terhubung (`DATABASE_URL` belum diisi atau migrasi belum dijalankan). Jalankan <code>pnpm db:migrate</code> lalu <code>pnpm db:seed</code> setelah mengisi <code>.env.local</code>.
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Link
          href="/admin/orders"
          className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-2 hover:border-[#286044] transition"
        >
          <div className="flex items-center justify-between text-[#3f5f4b]">
            <span className="text-xs font-medium">Pesanan Perlu Diproses</span>
            <ShoppingBag className="w-4 h-4 text-[#c86d2d]" />
          </div>
          <div className="text-2xl font-bold">{stats.activeOrders}</div>
          <p className="text-[11px] text-[#4b6b56]">Kelola order &amp; booking pickup Biteship</p>
        </Link>

        <Link
          href="/admin/channels"
          className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-2 hover:border-[#286044] transition"
        >
          <div className="flex items-center justify-between text-[#3f5f4b]">
            <span className="text-xs font-medium">Order Paxel Market</span>
            <Store className="w-4 h-4 text-[#286044]" />
          </div>
          <div className="text-2xl font-bold">{stats.paxelMarketOrders}</div>
          <p className="text-[11px] text-[#4b6b56]">Catat order &amp; sinkronkan kuota stok</p>
        </Link>

        <Link
          href="/admin/products"
          className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-2 hover:border-amber-500 transition"
        >
          <div className="flex items-center justify-between text-[#3f5f4b]">
            <span className="text-xs font-medium">Batch &le; 2 Hari Expired</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-amber-700">
            {stats.expiringSoonBatches}
          </div>
          <p className="text-[11px] text-[#4b6b56]">Prioritas kirim / promo cepat</p>
        </Link>

        <Link
          href="/admin/products"
          className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-2 hover:border-[#286044] transition"
        >
          <div className="flex items-center justify-between text-[#3f5f4b]">
            <span className="text-xs font-medium">Total Produk</span>
            <Package className="w-4 h-4 text-[#286044]" />
          </div>
          <div className="text-2xl font-bold">{stats.totalProducts}</div>
          <p className="text-[11px] text-[#4b6b56]">Kelola produk &amp; varian</p>
        </Link>

        <Link
          href="/admin/products"
          className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-2 hover:border-[#286044] transition"
        >
          <div className="flex items-center justify-between text-[#3f5f4b]">
            <span className="text-xs font-medium">Batch Panen Aktif</span>
            <Package className="w-4 h-4 text-[#286044]" />
          </div>
          <div className="text-2xl font-bold">{stats.activeBatches}</div>
          <p className="text-[11px] text-[#4b6b56]">Stok segar siap kirim</p>
        </Link>

        <Link
          href="/admin/cms"
          className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-2 hover:border-[#286044] transition"
        >
          <div className="flex items-center justify-between text-[#3f5f4b]">
            <span className="text-xs font-medium">Item CMS Konten</span>
            <FileText className="w-4 h-4 text-[#286044]" />
          </div>
          <div className="text-2xl font-bold">{stats.cmsTotal}</div>
          <p className="text-[11px] text-[#4b6b56]">Banner, halaman, artikel</p>
        </Link>

        <Link
          href="/admin/claims"
          className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-2 hover:border-[#c86d2d] transition"
        >
          <div className="flex items-center justify-between text-[#3f5f4b]">
            <span className="text-xs font-medium">Klaim Garansi Pending</span>
            <ShieldAlert className="w-4 h-4 text-[#c86d2d]" />
          </div>
          <div className="text-2xl font-bold">{stats.pendingClaims}</div>
          <p className="text-[11px] text-[#4b6b56]">Tinjau klaim kesegaran 6 jam</p>
        </Link>

        <Link
          href="/admin/vouchers"
          className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-2 hover:border-[#286044] transition"
        >
          <div className="flex items-center justify-between text-[#3f5f4b]">
            <span className="text-xs font-medium">Voucher Promo Aktif</span>
            <Tag className="w-4 h-4 text-[#286044]" />
          </div>
          <div className="text-2xl font-bold">{stats.activeVouchers}</div>
          <p className="text-[11px] text-[#4b6b56]">Kelola diskon &amp; subsidi ongkir</p>
        </Link>
      </div>
    </div>
  );
}
