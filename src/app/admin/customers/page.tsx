import { Download, MessageCircle, Users } from "lucide-react";
import {
  getCustomerDirectory,
  normalizeIndonesianPhone,
} from "@/lib/analytics/customers";
import { buildWhatsAppUrl } from "@/lib/contact";
import { CHANNEL_LABELS } from "@/lib/labels";
import { formatDateId, formatRupiah } from "@/lib/utils";
import { Badge } from "@/components/ui/form-controls";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const customers = await getCustomerDirectory().catch(() => []);
  const repeatCount = customers.filter((c) => c.paidOrders >= 2).length;
  const totalLtv = customers.reduce((sum, c) => sum + c.totalSpentIdr, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-[#286044]" />
            Pelanggan (CRM Ringan)
          </h1>
          <p className="text-sm text-[#3f5f4b]">
            Rekap pembeli unik lintas channel berdasarkan riwayat pesanan, frekuensi repeat order, dan total belanja.
          </p>
        </div>
        <a
          href="/api/export/customers"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#bfd4c3] bg-white px-3.5 text-xs font-medium text-[#163d28] hover:bg-[#e5f1e7]"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </a>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-1">
          <span className="text-xs text-[#4b6b56]">Total Pembeli Unik</span>
          <div className="text-2xl font-bold text-[#163d28]">
            {customers.length}
          </div>
        </div>
        <div className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-1">
          <span className="text-xs text-[#4b6b56]">
            Pembeli Repeat Order (&ge;2x Lunas)
          </span>
          <div className="text-2xl font-bold text-[#286044]">{repeatCount}</div>
        </div>
        <div className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-1">
          <span className="text-xs text-[#4b6b56]">Akumulasi Belanja Lunas</span>
          <div className="text-2xl font-bold text-[#163d28]">
            {formatRupiah(totalLtv)}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#c9dccd] bg-white overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#cfe0d2] bg-[#f4f8f4] text-left text-[#4b6b56]">
              <th className="p-3 font-semibold">Pelanggan</th>
              <th className="p-3 font-semibold">Kota Tujuan</th>
              <th className="p-3 font-semibold">Channel</th>
              <th className="p-3 font-semibold text-right">Order (Lunas)</th>
              <th className="p-3 font-semibold text-right">Total Belanja</th>
              <th className="p-3 font-semibold">Terakhir Order</th>
              <th className="p-3 font-semibold text-right">Hubungi</th>
            </tr>
          </thead>
          <tbody>
            {customers.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-[#4b6b56]">
                  Belum ada data pembeli masuk.
                </td>
              </tr>
            ) : (
              customers.map((c) => {
                const waDigits = normalizeIndonesianPhone(c.phone);
                const waHref = waDigits
                  ? `https://wa.me/${waDigits}?text=${encodeURIComponent(`Halo ${c.name}, terima kasih telah berbelanja hasil kebun Pupuan di Tika Farms!`)}`
                  : buildWhatsAppUrl(`Halo ${c.name}`);
                return (
                  <tr key={c.key} className="border-b border-[#e6efe7]">
                    <td className="p-3">
                      <strong className="block text-[#163d28]">{c.name}</strong>
                      <span className="text-[#4b6b56]">{c.phone}</span>
                      {c.email && (
                        <span className="block text-[11px] text-[#4b6b56]">
                          {c.email}
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-[#2f4b39]">
                      {c.city}, {c.province}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1">
                        {c.channels.map((ch) => (
                          <Badge key={ch} tone="neutral">
                            {CHANNEL_LABELS[ch] ?? ch}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="p-3 text-right">
                      <strong>{c.totalOrders}</strong>{" "}
                      <span className="text-[#4b6b56]">({c.paidOrders})</span>
                    </td>
                    <td className="p-3 text-right font-bold text-[#163d28]">
                      {formatRupiah(c.totalSpentIdr)}
                    </td>
                    <td className="p-3 text-[#4b6b56]">
                      {formatDateId(c.lastOrderAt)}
                    </td>
                    <td className="p-3 text-right">
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#25D366]/60 px-2.5 py-1 text-[11px] font-semibold text-[#163d28] hover:bg-[#edf8f0]"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
                        Chat
                      </a>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
