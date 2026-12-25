"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Product } from "@/db/schema";
import {
  createProductAction,
  updateProductAction,
} from "@/app/admin/products/actions";
import { Button } from "@/components/ui/button";
import {
  FieldLabel,
  Input,
  SelectInput,
  Textarea,
} from "@/components/ui/form-controls";
import { ImageUploader } from "@/components/admin/image-uploader";
import { getProductWholesaleTiers, type WholesaleTier } from "@/lib/wholesale";

export function ProductForm({ initialProduct }: { initialProduct?: Product }) {
  const isEdit = Boolean(initialProduct);
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);

  const [sku, setSku] = useState(initialProduct?.sku ?? "");
  const [name, setName] = useState(initialProduct?.name ?? "");
  const [slug, setSlug] = useState(initialProduct?.slug ?? "");
  const [category, setCategory] = useState(
    initialProduct?.category ?? "Buah Segar",
  );
  const [origin, setOrigin] = useState(
    initialProduct?.origin ?? "Pupuan, Tabanan, Bali",
  );
  const [description, setDescription] = useState(
    initialProduct?.description ?? "",
  );
  const [basePriceIdr, setBasePriceIdr] = useState(
    String(initialProduct?.basePriceIdr ?? 45000),
  );
  const [costPriceIdr, setCostPriceIdr] = useState(
    initialProduct?.costPriceIdr ? String(initialProduct.costPriceIdr) : "",
  );
  const [weightGrams, setWeightGrams] = useState(
    String(initialProduct?.weightGrams ?? 500),
  );
  const [lowStockThreshold, setLowStockThreshold] = useState(
    String(initialProduct?.lowStockThreshold ?? 5),
  );
  const [status, setStatus] = useState<"draft" | "active" | "archived">(
    initialProduct?.status ?? "active",
  );

  // Perishable fields
  const [storageType, setStorageType] = useState<
    "ambient" | "chiller" | "frozen"
  >(initialProduct?.storageType ?? "chiller");
  const [shelfLifeDays, setShelfLifeDays] = useState(
    String(initialProduct?.shelfLifeDays ?? 5),
  );
  const [requiresColdPackaging, setRequiresColdPackaging] = useState(
    initialProduct?.requiresColdPackaging ?? true,
  );
  const [packagingWeightGrams, setPackagingWeightGrams] = useState(
    String(initialProduct?.packagingWeightGrams ?? 150),
  );
  const [segments, setSegments] = useState<
    Array<"local_instant" | "domestic_perishable">
  >(
    initialProduct?.allowedCourierSegments ?? [
      "local_instant",
      "domestic_perishable",
    ],
  );
  const [wholesaleTiers, setWholesaleTiers] = useState<WholesaleTier[]>(() =>
    getProductWholesaleTiers(initialProduct?.metadata),
  );

  // Create-only fields
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [addInitialBatch, setAddInitialBatch] = useState(true);
  const todayStr = new Date().toISOString().slice(0, 10);
  const defaultExpiryStr = new Date(Date.now() + 5 * 86400_000)
    .toISOString()
    .slice(0, 10);
  const [batchCode, setBatchCode] = useState(
    `PANEN-${todayStr.replace(/-/g, "")}`,
  );
  const [harvestDate, setHarvestDate] = useState(todayStr);
  const [expiryDate, setExpiryDate] = useState(defaultExpiryStr);
  const [qtyInitial, setQtyInitial] = useState("20");

  function toggleSegment(seg: "local_instant" | "domestic_perishable") {
    setSegments((prev) =>
      prev.includes(seg) ? prev.filter((s) => s !== seg) : [...prev, seg],
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      try {
        const basePayload = {
          sku,
          slug: slug || undefined,
          name,
          description,
          category,
          origin,
          storageType,
          shelfLifeDays: Number(shelfLifeDays),
          requiresColdPackaging,
          packagingWeightGrams: Number(packagingWeightGrams),
          allowedCourierSegments: segments,
          basePriceIdr: Number(basePriceIdr),
          costPriceIdr: costPriceIdr ? Number(costPriceIdr) : null,
          weightGrams: Number(weightGrams),
          lowStockThreshold: Number(lowStockThreshold),
          status,
          wholesaleTiers: wholesaleTiers.filter(
            (t) => t.minQty >= 2 && t.discountPercent >= 1,
          ),
        };

        if (isEdit && initialProduct) {
          await updateProductAction(initialProduct.id, basePayload);
          setFeedback("Perubahan produk berhasil disimpan.");
        } else {
          await createProductAction({
            ...basePayload,
            imageUrls,
            initialBatch: addInitialBatch
              ? {
                  batchCode,
                  harvestDate,
                  expiryDate,
                  qtyInitial: Number(qtyInitial),
                }
              : undefined,
          });
        }
      } catch (err) {
        setFeedback(err instanceof Error ? err.message : "Gagal menyimpan produk.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {feedback && (
        <div className="rounded-lg border border-[#bfd4c3] bg-[#e2efe4] px-4 py-2.5 text-xs font-medium">
          {feedback}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-5">
          <section className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4">
            <h2 className="font-semibold text-base">Informasi Produk</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel>SKU Produk *</FieldLabel>
                <Input
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="PUP-MANGGIS-1KG"
                />
              </div>
              <div>
                <FieldLabel>Kategori *</FieldLabel>
                <SelectInput
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="Buah Segar">Buah Segar</option>
                  <option value="Sayur Organik">Sayur Organik</option>
                  <option value="Kopi & Kakao">Kopi & Kakao</option>
                  <option value="Rempah & Bumbu">Rempah & Bumbu</option>
                  <option value="Olahan Segar">Olahan Segar</option>
                </SelectInput>
              </div>
            </div>

            <div>
              <FieldLabel>Nama Produk *</FieldLabel>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Manggis Organik Pupuan Grade A"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel>Slug URL (otomatis jika kosong)</FieldLabel>
                <Input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="manggis-organik-pupuan-grade-a"
                />
              </div>
              <div>
                <FieldLabel>Asal Kebun</FieldLabel>
                <Input
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                />
              </div>
            </div>

            <div>
              <FieldLabel>Deskripsi Produk</FieldLabel>
              <Textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ceritakan karakter panen, rasa, dan cara penyimpanan untuk pelanggan..."
              />
            </div>

            <div className="grid sm:grid-cols-4 gap-3">
              <div>
                <FieldLabel>Harga Jual (IDR) *</FieldLabel>
                <Input
                  type="number"
                  required
                  min={100}
                  value={basePriceIdr}
                  onChange={(e) => setBasePriceIdr(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>HPP / Modal (IDR)</FieldLabel>
                <Input
                  type="number"
                  min={0}
                  value={costPriceIdr}
                  onChange={(e) => setCostPriceIdr(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Berat Bersih (g) *</FieldLabel>
                <Input
                  type="number"
                  required
                  min={10}
                  value={weightGrams}
                  onChange={(e) => setWeightGrams(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Status</FieldLabel>
                <SelectInput
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as "draft" | "active" | "archived")
                  }
                >
                  <option value="active">Aktif</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Arsip</option>
                </SelectInput>
              </div>
            </div>
          </section>

          {!isEdit && (
            <section className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-base">Foto Produk</h2>
                <ImageUploader
                  label="Upload Foto"
                  onUploaded={(url) => setImageUrls((prev) => [...prev, url])}
                />
              </div>
              {imageUrls.length === 0 ? (
                <p className="text-xs text-[#4b6b56]">
                  Belum ada foto diunggah. Anda juga bisa menambah foto setelah produk tersimpan.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  {imageUrls.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="rounded-lg border border-[#c9dccd] p-2 space-y-1.5"
                    >
                      <div className="text-[11px] truncate text-[#3f5f4b]">{url}</div>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        onClick={() =>
                          setImageUrls((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <Trash2 className="w-3 h-3" /> Hapus
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>

        <div className="lg:col-span-5 space-y-5">
          <section className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4">
            <h2 className="font-semibold text-base">
              Pengaturan Perishable & Kurir
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Suhu Simpan</FieldLabel>
                <SelectInput
                  value={storageType}
                  onChange={(e) =>
                    setStorageType(
                      e.target.value as "ambient" | "chiller" | "frozen",
                    )
                  }
                >
                  <option value="chiller">Chiller (Dingin 2-8°C)</option>
                  <option value="frozen">Frozen (Beku)</option>
                  <option value="ambient">Suhu Ruang (Ambient)</option>
                </SelectInput>
              </div>
              <div>
                <FieldLabel>Umur Simpan (Hari)</FieldLabel>
                <Input
                  type="number"
                  min={1}
                  required
                  value={shelfLifeDays}
                  onChange={(e) => setShelfLifeDays(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Berat Kemasan Dingin (g)</FieldLabel>
                <Input
                  type="number"
                  min={0}
                  value={packagingWeightGrams}
                  onChange={(e) => setPackagingWeightGrams(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Ambang Stok Menipis</FieldLabel>
                <Input
                  type="number"
                  min={0}
                  value={lowStockThreshold}
                  onChange={(e) => setLowStockThreshold(e.target.value)}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={requiresColdPackaging}
                onChange={(e) => setRequiresColdPackaging(e.target.checked)}
              />
              Wajib thermal bag / ice gel saat kirim luar kota
            </label>

            <div className="space-y-2">
              <FieldLabel>Segmen Kurir Diizinkan</FieldLabel>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={segments.includes("local_instant")}
                  onChange={() => toggleSegment("local_instant")}
                />
                Dalam Bali (GoSend / GrabExpress Instant & Same-Day)
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={segments.includes("domestic_perishable")}
                  onChange={() => toggleSegment("domestic_perishable")}
                />
                Luar Kota / Nasional (Paxel Same-Day / Next-Day / Cold Chain)
              </label>
            </div>

            {/* Harga Grosir Bertingkat */}
            <div className="space-y-2 border-t border-[#e6efe7] pt-3">
              <div className="flex items-center justify-between">
                <FieldLabel className="mb-0">Harga Grosir Bertingkat</FieldLabel>
                <button
                  type="button"
                  onClick={() =>
                    setWholesaleTiers((prev) => [
                      ...prev,
                      { minQty: prev.length === 0 ? 3 : 5, discountPercent: 5 },
                    ])
                  }
                  className="text-[11px] font-semibold text-[#c86d2d] hover:underline cursor-pointer"
                >
                  + Tambah Tier
                </button>
              </div>
              {wholesaleTiers.length === 0 ? (
                <p className="text-[11px] text-[#4b6b56]">
                  Opsional: beri diskon otomatis untuk pembelian qty banyak (mis. &ge;3 unit hemat 5%).
                </p>
              ) : (
                <div className="space-y-2">
                  {wholesaleTiers.map((tier, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-5">
                        <Input
                          type="number"
                          min={2}
                          value={tier.minQty}
                          onChange={(e) =>
                            setWholesaleTiers((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, minQty: Number(e.target.value) }
                                  : item,
                              ),
                            )
                          }
                          placeholder="Min Qty"
                        />
                      </div>
                      <div className="col-span-5">
                        <Input
                          type="number"
                          min={1}
                          max={80}
                          value={tier.discountPercent}
                          onChange={(e) =>
                            setWholesaleTiers((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      discountPercent: Number(e.target.value),
                                    }
                                  : item,
                              ),
                            )
                          }
                          placeholder="Diskon %"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setWholesaleTiers((prev) =>
                            prev.filter((_, i) => i !== idx),
                          )
                        }
                        className="col-span-2 flex justify-center p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                        title="Hapus tier"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {!isEdit && (
            <section className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="font-semibold text-sm">
                  Input Batch Panen Awal (FEFO)
                </span>
                <input
                  type="checkbox"
                  checked={addInitialBatch}
                  onChange={(e) => setAddInitialBatch(e.target.checked)}
                />
              </label>

              {addInitialBatch && (
                <div className="space-y-3">
                  <div>
                    <FieldLabel>Kode Batch</FieldLabel>
                    <Input
                      required
                      value={batchCode}
                      onChange={(e) => setBatchCode(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <FieldLabel>Tanggal Panen</FieldLabel>
                      <Input
                        type="date"
                        required
                        value={harvestDate}
                        onChange={(e) => setHarvestDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel>Batas Segar / Expired</FieldLabel>
                      <Input
                        type="date"
                        required
                        value={expiryDate}
                        onChange={(e) => setExpiryDate(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <FieldLabel>Jumlah Stok Awal</FieldLabel>
                    <Input
                      type="number"
                      min={1}
                      required
                      value={qtyInitial}
                      onChange={(e) => setQtyInitial(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </section>
          )}

          <Button type="submit" disabled={isPending} size="lg" className="w-full">
            <Plus className="w-4 h-4" />
            {isPending
              ? "Menyimpan..."
              : isEdit
                ? "Simpan Perubahan Produk"
                : "Buat Produk & Batch"}
          </Button>
        </div>
      </div>
    </form>
  );
}
