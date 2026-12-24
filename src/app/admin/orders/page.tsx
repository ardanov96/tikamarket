import Link from "next/link";
import { desc } from "drizzle-orm";
import { Download } from "lucide-react";
import { getDb } from "@/db";
import { orders } from "@/db/schema";
import { Badge } from "@/components/ui/form-controls";
import {
  CHANNEL_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/labels";
import { formatDateId, formatRupiah } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; channel?: string }>;
}) {
  const { q, status, channel } = await searchParams;
  let rows: (typeof orders.$inferSelect)[] = [];
  let dbReady = Boolean(process.env.DATABASE_URL);

  if (dbReady) {
    try {
      const db = getDb();
      rows = await db.select().from(orders).orderBy(desc(orders.orderedAt));
    } catch {
      dbReady = false;
    }
  }

  const filtered = rows.filter((o) => {
    const matchQ =
      !q ||
      o.orderNumber.toLowerCase().includes(q.toLowerCase()) ||
      o.customerName.toLowerCase().includes(q.toLowerCase());
    const matchStatus = !status || o.status === status;
    const matchChannel = !channel || o.channelType === channel;
    return matchQ && matchStatus && matchChannel;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Daftar Pesanan
          </h1>
          <p className="text-sm text-[#3f5f4b]">
            Kelola order dari Website serta Paxel Market, dan atur pickup kurir.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/api/export/orders"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#bfd4c3] bg-white text-xs font-medium hover:bg-[#e2efe4] transition"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </a>
          <Link
            href="/admin/orders/new"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#c86d2d] text-white text-xs font-semibold hover:opacity-95 transition"
          >
            + Order WhatsApp / Manual
          </Link>
          <Link
            href="/admin/channels"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#163d28] text-white text-xs font-semibold hover:bg-[#286044] transition"
          >
            Paxel Market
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
          placeholder="Cari nomor order atau nama pelanggan..."
          className="h-9 flex-1 min-w-[200px] rounded-lg border border-[#c5d9c9] px-3 text-sm"
        />
        <select
          name="channel"
          defaultValue={channel ?? ""}
          className="h-9 rounded-lg border border-[#c5d9c9] px-3 text-sm bg-white"
        >
          <option value="">Semua Channel</option>
          <option value="webstore">Website</option>
          <option value="paxel_market">Paxel Market</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="manual">Manual</option>
        </select>
        <select
          name="status"
          defaultValue={status ?? ""}
          className="h-9 rounded-lg border border-[#c5d9c9] px-3 text-sm bg-white"
        >
          <option value="">Semua Status</option>
          <option value="new">New</option>
          <option value="confirmed">Confirmed</option>
          <option value="packed">Packed</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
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
              <th className="py-3 px-4">Order</th>
              <th className="py-3 px-4">Channel</th>
              <th className="py-3 px-4">Pelanggan</th>
              <th className="py-3 px-4">Kurir &amp; Resi</th>
              <th className="py-3 px-4">Total</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-xs text-[#4b6b56]">
                  Belum ada pesanan masuk.
                </td>
              </tr>
            ) : (
              filtered.map((o) => (
                <tr
                  key={o.id}
                  className="border-b border-[#e6efe7] hover:bg-[#f4f8f4]/60"
                >
                  <td className="py-3 px-4">
                    <Link
                      href={`/admin/orders/${o.id}`}
                      className="font-mono font-semibold text-[#163d28] hover:text-[#c86d2d] block text-xs"
                    >
                      {o.orderNumber}
                    </Link>
                    <span className="text-[11px] text-[#4b6b56]">
                      {formatDateId(o.orderedAt)}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <Badge tone={o.channelType === "paxel_market" ? "info" : "neutral"}>
                      {CHANNEL_LABELS[o.channelType] ?? o.channelType}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <strong className="block text-[#163d28]">{o.customerName}</strong>
                    <span className="text-[#4b6b56]">
                      {o.shippingAddress.city}, {o.shippingAddress.province}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <span className="uppercase font-medium">
                      {o.courierCode ?? "-"} {o.courierService ?? ""}
                    </span>
                    <span className="block font-mono text-[11px] text-[#4b6b56]">
                      {o.trackingNumber ?? "Belum ada resi"}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-xs">
                    {formatRupiah(o.totalIdr)}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-col gap-1 items-start">
                      <Badge
                        tone={
                          o.paymentStatus === "paid"
                            ? "success"
                            : o.paymentStatus === "failed"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {PAYMENT_STATUS_LABELS[o.paymentStatus] ?? o.paymentStatus}
                      </Badge>
                      <Badge tone="neutral">
                        {ORDER_STATUS_LABELS[o.status] ?? o.status}
                      </Badge>
                    </div>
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
