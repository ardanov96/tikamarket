import Link from "next/link";
import { desc } from "drizzle-orm";
import { Download, Plus, Snowflake, Sun } from "lucide-react";
import { getDb } from "@/db";
import { products } from "@/db/schema";
import { Badge } from "@/components/ui/form-controls";
import { PRODUCT_STATUS_LABELS, STORAGE_LABELS } from "@/lib/labels";
import { formatRupiah } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; storage?: string }>;
}) {
  const { q, storage } = await searchParams;

  let rows: (typeof products.$inferSelect)[] = [];
  let dbReady = Boolean(process.env.DATABASE_URL);

  if (dbReady) {
    try {
      const db = getDb();
      rows = await db
        .select()
        .from(products)
        .orderBy(desc(products.updatedAt));
    } catch {
      dbReady = false;
    }
  }

  const filtered = rows.filter((p) => {
    const matchQ =
      !q ||
      p.name.toLowerCase().includes(q.toLowerCase()) ||
      p.sku.toLowerCase().includes(q.toLowerCase());
    const matchStorage = !storage || p.storageType === storage;
    return matchQ && matchStorage;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Produk & Batch Panen
          </h1>
          <p className="text-sm text-[#3f5f4b]">
            Kelola hasil perkebunan Pupuan, pengaturan suhu/kurir perishable, dan stok FEFO.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/api/export/products"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#bfd4c3] bg-white text-xs font-medium hover:bg-[#e2efe4] transition"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </a>
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#163d28] text-white text-xs font-semibold hover:bg-[#286044] transition"
          >
            <Plus className="w-4 h-4" />
            Tambah Produk
          </Link>
        </div>
      </div>

      {!dbReady && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
          Database MySQL belum terhubung (`DATABASE_URL` kosong atau migrasi belum dijalankan).
        </div>
      )}

      <form className="flex flex-wrap gap-3 bg-white p-4 rounded-xl border border-[#c9dccd]">
        <input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Cari nama produk atau SKU..."
          className="h-9 flex-1 min-w-[200px] rounded-lg border border-[#c5d9c9] px-3 text-sm"
        />
        <select
          name="storage"
          defaultValue={storage ?? ""}
          className="h-9 rounded-lg border border-[#c5d9c9] px-3 text-sm bg-white"
        >
          <option value="">Semua Penyimpanan</option>
          <option value="chiller">Chiller</option>
          <option value="frozen">Frozen</option>
          <option value="ambient">Ambient</option>
        </select>
        <button
          type="submit"
          className="h-9 px-4 rounded-lg bg-[#e2efe4] text-xs font-semibold hover:bg-[#c9dccd] cursor-pointer"
        >
          Filter
        </button>
      </form>

      <div className="rounded-xl border border-[#c9dccd] bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#cfe0d2] text-left text-xs text-[#4b6b56] bg-[#f4f8f4]">
              <th className="py-3 px-4">Produk</th>
              <th className="py-3 px-4">Kategori</th>
              <th className="py-3 px-4">Perishable</th>
              <th className="py-3 px-4">Harga</th>
              <th className="py-3 px-4">Stok Segar</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-xs text-[#4b6b56]">
                  Belum ada produk yang cocok. Klik &quot;Tambah Produk&quot; untuk mulai.
                </td>
              </tr>
            ) : (
              filtered.map((p) => (
                <tr
                  key={p.id}
                  className="border-b border-[#e6efe7] hover:bg-[#f4f8f4]/60"
                >
                  <td className="py-3 px-4">
                    <Link
                      href={`/admin/products/${p.id}`}
                      className="font-semibold text-[#163d28] hover:text-[#c86d2d] block"
                    >
                      {p.name}
                    </Link>
                    <span className="text-[11px] font-mono text-[#4b6b56]">
                      {p.sku} · {p.weightGrams}g
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs">{p.category}</td>
                  <td className="py-3 px-4 text-xs">
                    <div className="inline-flex items-center gap-1 font-medium">
                      {p.storageType === "ambient" ? (
                        <Sun className="w-3.5 h-3.5 text-amber-600" />
                      ) : (
                        <Snowflake className="w-3.5 h-3.5 text-sky-600" />
                      )}
                      <span>{STORAGE_LABELS[p.storageType] ?? p.storageType}</span>
                    </div>
                    <div className="text-[11px] text-[#4b6b56]">
                      Tahan {p.shelfLifeDays} hari
                    </div>
                  </td>
                  <td className="py-3 px-4 font-medium">
                    {formatRupiah(p.basePriceIdr)}
                  </td>
                  <td className="py-3 px-4">
                    <Badge
                      tone={
                        p.stock <= 0
                          ? "danger"
                          : p.stock <= p.lowStockThreshold
                            ? "warning"
                            : "success"
                      }
                    >
                      {p.stock} unit
                    </Badge>
                  </td>
                  <td className="py-3 px-4">
                    <Badge tone={p.status === "active" ? "success" : "neutral"}>
                      {PRODUCT_STATUS_LABELS[p.status] ?? p.status}
                    </Badge>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
