"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Power, Trash2 } from "lucide-react";
import type { Voucher } from "@/db/schema";
import {
  createVoucherAction,
  deleteVoucherAction,
  toggleVoucherAction,
} from "@/app/admin/vouchers/actions";
import { Button } from "@/components/ui/button";
import {
  Badge,
  FieldLabel,
  Input,
  SelectInput,
} from "@/components/ui/form-controls";
import { formatDateId, formatRupiah } from "@/lib/utils";

export function VouchersManager({ initialVouchers }: { initialVouchers: Voucher[] }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<
    "fixed_amount" | "percent" | "free_shipping"
  >("fixed_amount");
  const [discountValue, setDiscountValue] = useState("15000");
  const [maxDiscountIdr, setMaxDiscountIdr] = useState("");
  const [minSubtotalIdr, setMinSubtotalIdr] = useState("100000");
  const [usageLimit, setUsageLimit] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await createVoucherAction({
        code,
        description,
        discountType,
        discountValue: Number(discountValue) || 0,
        maxDiscountIdr: maxDiscountIdr ? Number(maxDiscountIdr) : undefined,
        minSubtotalIdr: Number(minSubtotalIdr) || 0,
        usageLimit: usageLimit ? Number(usageLimit) : undefined,
        expiresAt: expiresAt || undefined,
      });
      setCode("");
      setDescription("");
      setMaxDiscountIdr("");
      setUsageLimit("");
      setExpiresAt("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat voucher.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreate}
        className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4"
      >
        <h2 className="text-sm font-bold text-[#163d28] flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-[#c86d2d]" />
          Buat Kode Voucher Baru
        </h2>
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <FieldLabel>Kode Voucher *</FieldLabel>
            <Input
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="PUPUANSEGAR"
              className="uppercase font-mono"
            />
          </div>
          <div className="lg:col-span-2">
            <FieldLabel>Keterangan Promo *</FieldLabel>
            <Input
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Potongan panen perdana Rp 15.000"
            />
          </div>
          <div>
            <FieldLabel>Tipe Diskon</FieldLabel>
            <SelectInput
              value={discountType}
              onChange={(e) =>
                setDiscountType(
                  e.target.value as "fixed_amount" | "percent" | "free_shipping",
                )
              }
            >
              <option value="fixed_amount">Potongan Nominal (Rp)</option>
              <option value="percent">Persentase (%)</option>
              <option value="free_shipping">Subsidi Ongkir (Rp)</option>
            </SelectInput>
          </div>
          <div>
            <FieldLabel>
              {discountType === "percent" ? "Persen (%)" : "Nilai Potongan (Rp)"}
            </FieldLabel>
            <Input
              type="number"
              min={0}
              required
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel>Maks. Potongan (Rp, opsional)</FieldLabel>
            <Input
              type="number"
              min={0}
              value={maxDiscountIdr}
              onChange={(e) => setMaxDiscountIdr(e.target.value)}
              placeholder="Khusus diskon %"
            />
          </div>
          <div>
            <FieldLabel>Min. Belanja Produk (Rp)</FieldLabel>
            <Input
              type="number"
              min={0}
              value={minSubtotalIdr}
              onChange={(e) => setMinSubtotalIdr(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel>Kuota Pakai (opsional)</FieldLabel>
            <Input
              type="number"
              min={1}
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value)}
              placeholder="Tanpa batas"
            />
          </div>
          <div>
            <FieldLabel>Berlaku Sampai (opsional)</FieldLabel>
            <Input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex items-end justify-end">
            <Button type="submit" variant="harvest" disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan Voucher"}
            </Button>
          </div>
        </div>
      </form>

      <div className="rounded-xl border border-[#c9dccd] bg-white overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#cfe0d2] bg-[#f4f8f4] text-left text-[#4b6b56]">
              <th className="p-3 font-semibold">Kode</th>
              <th className="p-3 font-semibold">Promo</th>
              <th className="p-3 font-semibold">Potongan</th>
              <th className="p-3 font-semibold">Min. Belanja</th>
              <th className="p-3 font-semibold">Terpakai</th>
              <th className="p-3 font-semibold">Berakhir</th>
              <th className="p-3 font-semibold">Status</th>
              <th className="p-3 font-semibold text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {initialVouchers.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-6 text-center text-[#4b6b56]">
                  Belum ada voucher promo.
                </td>
              </tr>
            ) : (
              initialVouchers.map((v) => (
                <tr key={v.id} className="border-b border-[#e6efe7]">
                  <td className="p-3 font-mono font-bold text-[#163d28]">
                    {v.code}
                  </td>
                  <td className="p-3 text-[#3f5f4b]">{v.description}</td>
                  <td className="p-3 font-semibold text-[#163d28]">
                    {v.discountType === "percent"
                      ? `${v.discountValue}%${v.maxDiscountIdr ? ` (maks ${formatRupiah(v.maxDiscountIdr)})` : ""}`
                      : v.discountType === "free_shipping"
                        ? `Ongkir s/d ${v.discountValue > 0 ? formatRupiah(v.discountValue) : "Gratis"}`
                        : formatRupiah(v.discountValue)}
                  </td>
                  <td className="p-3">{formatRupiah(v.minSubtotalIdr)}</td>
                  <td className="p-3">
                    {v.usedCount} / {v.usageLimit ?? "∞"}
                  </td>
                  <td className="p-3 text-[#4b6b56]">
                    {v.expiresAt ? formatDateId(v.expiresAt) : "Tanpa batas"}
                  </td>
                  <td className="p-3">
                    <Badge tone={v.isActive ? "success" : "neutral"}>
                      {v.isActive ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </td>
                  <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={async () => {
                        await toggleVoucherAction(v.id, !v.isActive);
                        router.refresh();
                      }}
                      title={v.isActive ? "Nonaktifkan" : "Aktifkan"}
                      className="inline-flex items-center rounded border border-[#c9dccd] p-1.5 hover:bg-[#e2efe4] cursor-pointer"
                    >
                      <Power className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteVoucherAction(v.id);
                        router.refresh();
                      }}
                      title="Hapus"
                      className="inline-flex items-center rounded border border-red-200 p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
