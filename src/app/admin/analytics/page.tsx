import Link from "next/link";
import { AlertTriangle, BarChart3, ShieldAlert, TrendingUp, Trash2 } from "lucide-react";
import { getAnalyticsSnapshot } from "@/lib/analytics/dashboard";
import { Badge } from "@/components/ui/form-controls";
import { CHANNEL_LABELS } from "@/lib/labels";
import { formatDateId, formatRupiah } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const dbReady = Boolean(process.env.DATABASE_URL);
  let data = await getAnalyticsSnapshot().catch(() => null);

  if (!data) {
    data = {
      revenue7dIdr: 0,
      revenue30dIdr: 0,
      paidOrderCount30d: 0,
      avgOrderValueIdr: 0,
      dailyRevenue: [],
      channelBreakdown: [],
      bestSellers: [],
      expiringSoonBatches: [],
      expiredWasteBatches: [],
      totalWasteValueIdr: 0,
      claimsSummary: {
        totalClaims: 0,
        pendingClaims: 0,
        approvedRefundIdr: 0,
        approvedReshipCount: 0,
      },
    };
  }

  const maxDaily = Math.max(
    1,
    ...data.dailyRevenue.map((d) => d.revenueIdr),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Analitik Penjualan &amp; Spoilage Panen
        </h1>
        <p className="text-sm text-[#3f5f4b]">
          Pantau omzet lintas channel (Website &amp; Paxel Market), produk terlaris, serta risiko kedaluwarsa batch segar.
        </p>
      </div>

      {!dbReady && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
          Database MySQL belum terhubung (`DATABASE_URL` kosong). Metrik akan terisi otomatis setelah transaksi masuk.
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#3f5f4b]">
            <span>Omzet 7 Hari Terakhir</span>
            <TrendingUp className="w-4 h-4 text-[#286044]" />
          </div>
          <div className="text-2xl font-bold">{formatRupiah(data.revenue7dIdr)}</div>
        </div>

        <div className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#3f5f4b]">
            <span>Omzet 30 Hari (Paid)</span>
            <BarChart3 className="w-4 h-4 text-[#c86d2d]" />
          </div>
          <div className="text-2xl font-bold">{formatRupiah(data.revenue30dIdr)}</div>
          <p className="text-[11px] text-[#4b6b56]">
            {data.paidOrderCount30d} pesanan lunas · Rata-rata{" "}
            {formatRupiah(data.avgOrderValueIdr)}
          </p>
        </div>

        <div className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#3f5f4b]">
            <span>Batch Kritis (&le; 2 Hari)</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-amber-700">
            {data.expiringSoonBatches.length} batch
          </div>
          <p className="text-[11px] text-[#4b6b56]">
            Perlu promo flash sale / prioritas kirim
          </p>
        </div>

        <div className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#3f5f4b]">
            <span>Estimasi Waste / Kedaluwarsa</span>
            <Trash2 className="w-4 h-4 text-red-600" />
          </div>
          <div className="text-2xl font-bold text-red-700">
            {formatRupiah(data.totalWasteValueIdr)}
          </div>
          <p className="text-[11px] text-[#4b6b56]">
            {data.expiredWasteBatches.length} batch melewati batas segar
          </p>
        </div>

        <Link
          href="/admin/claims"
          className="sm:col-span-2 lg:col-span-4 rounded-xl border border-[#c9dccd] bg-white p-5 flex flex-wrap items-center justify-between gap-4 hover:border-[#286044] transition"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e5f1e7] text-[#163d28]">
              <ShieldAlert className="w-5 h-5 text-[#c86d2d]" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#163d28]">
                Ringkasan Klaim Garansi Kesegaran 6 Jam
              </p>
              <p className="text-[11px] text-[#4b6b56]">
                {data.claimsSummary.totalClaims} total tiket ·{" "}
                {data.claimsSummary.pendingClaims} menunggu tinjauan ·{" "}
                {data.claimsSummary.approvedReshipCount} kirim ulang
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[11px] text-[#4b6b56] block">
              Total Refund Disetujui
            </span>
            <strong className="text-base text-[#163d28]">
              {formatRupiah(data.claimsSummary.approvedRefundIdr)}
            </strong>
          </div>
        </Link>
      </div>

      {/* Grafik Omzet 7 Hari & Channel Breakdown */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4">
          <h2 className="font-semibold text-base">Tren Omzet 7 Hari Terakhir</h2>
          {data.dailyRevenue.length === 0 ? (
            <p className="text-xs text-[#4b6b56]">Belum ada data transaksi.</p>
          ) : (
            <div className="grid grid-cols-7 gap-2 items-end h-48 pt-6">
              {data.dailyRevenue.map((day) => {
                const heightPct = Math.max(
                  6,
                  Math.round((day.revenueIdr / maxDaily) * 100),
                );
                return (
                  <div
                    key={day.dateLabel}
                    className="flex flex-col items-center justify-end h-full gap-1.5"
                  >
                    <span className="text-[10px] font-medium text-[#3f5f4b]">
                      {day.revenueIdr > 0
                        ? `${Math.round(day.revenueIdr / 1000)}rb`
                        : "0"}
                    </span>
                    <div
                      className="w-full max-w-[36px] rounded-t-md bg-[#286044]"
                      style={{ height: `${heightPct}%` }}
                      title={`${day.dateLabel}: ${formatRupiah(day.revenueIdr)} (${day.orderCount} order)`}
                    />
                    <span className="text-[10px] font-mono text-[#4b6b56]">
                      {day.dateLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4">
          <h2 className="font-semibold text-base">Omzet Per Channel (30 Hari)</h2>
          {data.channelBreakdown.length === 0 ? (
            <p className="text-xs text-[#4b6b56]">Belum ada order lunas.</p>
          ) : (
            <div className="space-y-3">
              {data.channelBreakdown.map((ch) => (
                <div
                  key={ch.channelType}
                  className="flex items-center justify-between border-b border-[#e6efe7] pb-2.5 text-xs"
                >
                  <div>
                    <Badge tone={ch.channelType === "paxel_market" ? "info" : "neutral"}>
                      {CHANNEL_LABELS[ch.channelType] ?? ch.channelType}
                    </Badge>
                    <span className="ml-2 text-[#4b6b56]">
                      {ch.orderCount} order
                    </span>
                  </div>
                  <strong className="text-sm">{formatRupiah(ch.revenueIdr)}</strong>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Best Sellers & Spoilage Risk */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 rounded-xl border border-[#c9dccd] bg-white p-5 space-y-3">
          <h2 className="font-semibold text-base">Produk Terlaris (30 Hari)</h2>
          {data.bestSellers.length === 0 ? (
            <p className="text-xs text-[#4b6b56]">Belum ada penjualan tercatat.</p>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#cfe0d2] text-left text-[#4b6b56]">
                  <th className="py-2 pr-3">Produk</th>
                  <th className="py-2 pr-3">Terjual</th>
                  <th className="py-2 text-right">Omzet</th>
                </tr>
              </thead>
              <tbody>
                {data.bestSellers.map((row) => (
                  <tr key={row.sku} className="border-b border-[#e6efe7]">
                    <td className="py-2 pr-3">
                      <strong className="block">{row.productName}</strong>
                      <span className="font-mono text-[10px] text-[#4b6b56]">
                        {row.sku}
                      </span>
                    </td>
                    <td className="py-2 pr-3 font-semibold">{row.qtySold}</td>
                    <td className="py-2 text-right font-medium">
                      {formatRupiah(row.revenueIdr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="lg:col-span-6 rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4">
          <h2 className="font-semibold text-base">
            Peringatan Batch Mendekati &amp; Lewat Kedaluwarsa
          </h2>

          {data.expiringSoonBatches.length === 0 &&
          data.expiredWasteBatches.length === 0 ? (
            <p className="text-xs text-[#4b6b56]">
              Semua batch panen saat ini dalam kondisi segar aman.
            </p>
          ) : (
            <div className="space-y-3">
              {[...data.expiredWasteBatches, ...data.expiringSoonBatches].map(
                (b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[#e2efe4] bg-[#f4f8f4] p-3 text-xs"
                  >
                    <div>
                      <Link
                        href={`/admin/products/${b.productId}`}
                        className="font-semibold text-[#163d28] hover:text-[#c86d2d]"
                      >
                        {b.productName}
                      </Link>
                      <p className="text-[11px] text-[#4b6b56]">
                        Batch <span className="font-mono">{b.batchCode}</span> ·
                        Sisa {b.qtyRemaining} unit · Batas:{" "}
                        {formatDateId(b.expiryDate)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <Badge tone={b.daysLeft <= 0 ? "danger" : "warning"}>
                        {b.daysLeft <= 0
                          ? "Kedaluwarsa"
                          : `Sisa ${b.daysLeft} hari`}
                      </Badge>
                      <p className="text-[11px] text-[#4b6b56] mt-1">
                        Risiko: {formatRupiah(b.estimatedLossIdr)}
                      </p>
                    </div>
                  </div>
                ),
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
