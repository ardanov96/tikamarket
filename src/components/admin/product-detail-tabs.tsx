"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import type {
  InventoryBatch,
  Product,
  ProductImage,
  ProductVariant,
} from "@/db/schema";
import {
  addHarvestBatchAction,
  addProductImageAction,
  createVariantAction,
  deleteBatchAction,
  deleteProductAction,
  deleteProductImageAction,
  deleteVariantAction,
} from "@/app/admin/products/actions";
import { ProductForm } from "@/components/admin/product-form";
import { ImageUploader } from "@/components/admin/image-uploader";
import { Button } from "@/components/ui/button";
import {
  Badge,
  FieldLabel,
  Input,
  SelectInput,
} from "@/components/ui/form-controls";
import { formatDateId, formatRupiah } from "@/lib/utils";

export function ProductDetailManager({
  product,
  variants,
  images,
  batches,
}: {
  product: Product;
  variants: ProductVariant[];
  images: ProductImage[];
  batches: InventoryBatch[];
}) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);

  // Variant form
  const [vSku, setVSku] = useState(`${product.sku}-V1`);
  const [vName, setVName] = useState("");
  const [vPrice, setVPrice] = useState(String(product.basePriceIdr));
  const [vWeight, setVWeight] = useState(String(product.weightGrams));

  // Batch form
  const todayStr = new Date().toISOString().slice(0, 10);
  const defaultExp = new Date(
    Date.now() + product.shelfLifeDays * 86400_000,
  )
    .toISOString()
    .slice(0, 10);
  const [bCode, setBCode] = useState(`PANEN-${todayStr.replace(/-/g, "")}`);
  const [bVariantId, setBVariantId] = useState("");
  const [bHarvest, setBHarvest] = useState(todayStr);
  const [bExpiry, setBExpiry] = useState(defaultExp);
  const [bQty, setBQty] = useState("25");
  const [bNotes, setBNotes] = useState("");

  function runAction(fn: () => Promise<void>, msg: string) {
    setFeedback(null);
    startTransition(async () => {
      try {
        await fn();
        setFeedback(msg);
      } catch (err) {
        setFeedback(err instanceof Error ? err.message : "Aksi gagal.");
      }
    });
  }

  const nowMs = Date.now();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold">{product.name}</h1>
            <Badge tone={product.stock > 0 ? "success" : "danger"}>
              Stok Segar Aktif: {product.stock}
            </Badge>
          </div>
          <p className="text-xs text-[#3f5f4b] font-mono mt-1">
            SKU: {product.sku} · Slug: {product.slug}
          </p>
        </div>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          disabled={isPending}
          onClick={() => {
            if (confirm("Hapus produk beserta seluruh varian & batch panennya?")) {
              startTransition(() => deleteProductAction(product.id));
            }
          }}
        >
          <Trash2 className="w-3.5 h-3.5" />
          Hapus Produk
        </Button>
      </div>

      {feedback && (
        <div className="rounded-lg border border-[#bfd4c3] bg-[#e2efe4] px-4 py-2.5 text-xs font-medium">
          {feedback}
        </div>
      )}

      {/* Batch Panen FEFO */}
      <section className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-5">
        <div>
          <h2 className="font-semibold text-base">
            Batch Panen & Umur Simpan (FEFO)
          </h2>
          <p className="text-xs text-[#3f5f4b]">
            Stok aktif produk otomatis dihitung dari jumlah batch yang belum kedaluwarsa. Pesanan akan memotong batch paling cepat habis masa simpannya lebih dulu.
          </p>
        </div>

        <form
          className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end bg-[#f4f8f4] p-4 rounded-xl border border-[#d2e3d5]"
          onSubmit={(e) => {
            e.preventDefault();
            runAction(async () => {
              await addHarvestBatchAction({
                productId: product.id,
                variantId: bVariantId || null,
                batchCode: bCode,
                harvestDate: bHarvest,
                expiryDate: bExpiry,
                qtyInitial: Number(bQty),
                notes: bNotes || undefined,
              });
              setBNotes("");
            }, "Batch panen berhasil ditambahkan dan stok disinkronkan.");
          }}
        >
          <div>
            <FieldLabel>Kode Batch</FieldLabel>
            <Input
              required
              value={bCode}
              onChange={(e) => setBCode(e.target.value)}
            />
          </div>
          {variants.length > 0 && (
            <div>
              <FieldLabel>Varian</FieldLabel>
              <SelectInput
                value={bVariantId}
                onChange={(e) => setBVariantId(e.target.value)}
              >
                <option value="">-- Umum Produk --</option>
                {variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.sku})
                  </option>
                ))}
              </SelectInput>
            </div>
          )}
          <div>
            <FieldLabel>Tgl Panen</FieldLabel>
            <Input
              type="date"
              required
              value={bHarvest}
              onChange={(e) => setBHarvest(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel>Tgl Kedaluwarsa</FieldLabel>
            <Input
              type="date"
              required
              value={bExpiry}
              onChange={(e) => setBExpiry(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel>Jumlah (Qty)</FieldLabel>
            <Input
              type="number"
              min={1}
              required
              value={bQty}
              onChange={(e) => setBQty(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={isPending}>
            <Plus className="w-4 h-4" />
            Tambah Batch
          </Button>
        </form>

        {batches.length === 0 ? (
          <p className="text-xs text-[#4b6b56]">
            Belum ada batch panen. Tambahkan batch panen di atas agar stok aktif terisi.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#cfe0d2] text-left text-[#4b6b56]">
                  <th className="py-2 pr-3">Kode Batch</th>
                  <th className="py-2 pr-3">Varian</th>
                  <th className="py-2 pr-3">Panen</th>
                  <th className="py-2 pr-3">Batas Segar</th>
                  <th className="py-2 pr-3">Sisa / Awal</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {batches.map((b) => {
                  const expMs = new Date(b.expiryDate).getTime();
                  const daysLeft = Math.ceil((expMs - nowMs) / 86400_000);
                  const variant = variants.find((v) => v.id === b.variantId);
                  return (
                    <tr key={b.id} className="border-b border-[#e6efe7]">
                      <td className="py-2.5 pr-3 font-mono font-semibold">
                        {b.batchCode}
                      </td>
                      <td className="py-2.5 pr-3">
                        {variant ? variant.name : "Produk Utama"}
                      </td>
                      <td className="py-2.5 pr-3">{formatDateId(b.harvestDate)}</td>
                      <td className="py-2.5 pr-3">{formatDateId(b.expiryDate)}</td>
                      <td className="py-2.5 pr-3 font-semibold">
                        {b.qtyRemaining} / {b.qtyInitial}
                      </td>
                      <td className="py-2.5 pr-3">
                        {daysLeft <= 0 ? (
                          <Badge tone="danger">Kedaluwarsa</Badge>
                        ) : daysLeft <= 2 ? (
                          <Badge tone="warning">Sisa {daysLeft} hari</Badge>
                        ) : (
                          <Badge tone="success">Segar ({daysLeft} hari)</Badge>
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={isPending}
                          onClick={() =>
                            runAction(
                              () => deleteBatchAction(b.id, product.id),
                              "Batch dihapus dan stok disinkronkan.",
                            )
                          }
                        >
                          <Trash2 className="w-3.5 h-3.5 text-red-600" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Varian & Foto */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4">
          <h2 className="font-semibold text-base">Varian Kemasan</h2>
          <form
            className="grid sm:grid-cols-2 gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              runAction(async () => {
                await createVariantAction({
                  productId: product.id,
                  sku: vSku,
                  name: vName,
                  priceIdr: Number(vPrice),
                  weightGrams: Number(vWeight),
                });
                setVName("");
              }, "Varian berhasil ditambahkan.");
            }}
          >
            <div>
              <FieldLabel>SKU Varian</FieldLabel>
              <Input
                required
                value={vSku}
                onChange={(e) => setVSku(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Nama Varian (mis. 1 Kg / Box)</FieldLabel>
              <Input
                required
                value={vName}
                onChange={(e) => setVName(e.target.value)}
                placeholder="Kemasan 1 Kg"
              />
            </div>
            <div>
              <FieldLabel>Harga (IDR)</FieldLabel>
              <Input
                type="number"
                required
                value={vPrice}
                onChange={(e) => setVPrice(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Berat (Gram)</FieldLabel>
              <Input
                type="number"
                required
                value={vWeight}
                onChange={(e) => setVWeight(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" size="sm" disabled={isPending}>
                <Plus className="w-3.5 h-3.5" /> Tambah Varian
              </Button>
            </div>
          </form>

          {variants.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#eee6d6]">
              {variants.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between text-xs py-1.5"
                >
                  <div>
                    <strong className="text-[#163d28]">{v.name}</strong>{" "}
                    <span className="font-mono text-[#4b6b56]">({v.sku})</span>
                    <div className="text-[#3f5f4b]">
                      {formatRupiah(v.priceIdr)} · {v.weightGrams}g · Stok: {v.stock}
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={isPending}
                    onClick={() =>
                      runAction(
                        () => deleteVariantAction(v.id, product.id),
                        "Varian dihapus.",
                      )
                    }
                  >
                    <Trash2 className="w-3.5 h-3.5 text-red-600" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base">Galeri Foto Produk</h2>
            <ImageUploader
              label="Tambah Foto"
              onUploaded={(url) =>
                runAction(
                  () => addProductImageAction(product.id, url),
                  "Foto ditambahkan.",
                )
              }
            />
          </div>
          {images.length === 0 ? (
            <p className="text-xs text-[#4b6b56]">Belum ada foto tersimpan.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {images.map((img) => (
                <div
                  key={img.id}
                  className="rounded-lg border border-[#c9dccd] p-2 space-y-2"
                >
                  <p className="text-[11px] truncate text-[#3f5f4b]">{img.url}</p>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={isPending}
                    onClick={() =>
                      runAction(
                        () => deleteProductImageAction(img.id, product.id),
                        "Foto dihapus.",
                      )
                    }
                  >
                    <Trash2 className="w-3 h-3" /> Hapus
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Form Edit Produk */}
      <ProductForm initialProduct={product} />
    </div>
  );
}
