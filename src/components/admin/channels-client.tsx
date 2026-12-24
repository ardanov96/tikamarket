"use client";

import { useState, useTransition } from "react";
import { RefreshCw, Plus, Upload } from "lucide-react";
import type {
  Channel,
  ChannelProduct,
  Product,
  ProductVariant,
  SyncJob,
} from "@/db/schema";
import {
  importPaxelMarketCsvAction,
  mapProductToPaxelMarketAction,
  recordPaxelMarketOrderAction,
  upsertPaxelMarketChannelAction,
} from "@/app/admin/channels/actions";
import { Button } from "@/components/ui/button";
import {
  Badge,
  FieldLabel,
  Input,
  SelectInput,
  Textarea,
} from "@/components/ui/form-controls";
import { formatDateId } from "@/lib/utils";

export function ChannelsClient({
  paxelChannel,
  products,
  variants,
  mappings,
  syncJobs,
}: {
  paxelChannel: Channel | null;
  products: Product[];
  variants: ProductVariant[];
  mappings: ChannelProduct[];
  syncJobs: SyncJob[];
}) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);

  // Channel settings state
  const [merchantName, setMerchantName] = useState(
    paxelChannel?.credentials.merchantName ?? "Tika Fresh Pupuan",
  );
  const [pickupCity, setPickupCity] = useState(
    String(paxelChannel?.config?.pickupCity ?? "Tabanan / Denpasar, Bali"),
  );
  const [safetyBuffer, setSafetyBuffer] = useState(
    String(paxelChannel?.config?.safetyBuffer ?? 2),
  );

  // Mapping state
  const [mapProductId, setMapProductId] = useState(products[0]?.id ?? "");
  const [externalId, setExternalId] = useState(products[0]?.sku ?? "");

  // Quick Paxel Market order entry state
  const [pmOrderId, setPmOrderId] = useState("");
  const [pmProductId, setPmProductId] = useState(products[0]?.id ?? "");
  const [pmVariantId, setPmVariantId] = useState("");
  const [pmQty, setPmQty] = useState("1");
  const [pmName, setPmName] = useState("");
  const [pmPhone, setPmPhone] = useState("");
  const [pmCity, setPmCity] = useState("Jakarta Selatan");

  // CSV bulk import state
  const [csvText, setCsvText] = useState(
    "externalOrderId,sku,quantity,customerName,customerPhone,city\n",
  );

  const selectedProductVariants = variants.filter(
    (v) => v.productId === pmProductId,
  );
  const bufferNum = Number(safetyBuffer) || 0;

  function runAction(fn: () => Promise<void>, successMessage: string) {
    setFeedback(null);
    startTransition(async () => {
      try {
        await fn();
        setFeedback(successMessage);
      } catch (err) {
        setFeedback(err instanceof Error ? err.message : "Aksi gagal.");
      }
    });
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="rounded-lg border border-[#bfd4c3] bg-[#e2efe4] px-4 py-2.5 text-xs font-medium text-[#163d28]">
          {feedback}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Konfigurasi Paxel Market */}
        <form
          className="lg:col-span-5 rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4 h-fit"
          onSubmit={(e) => {
            e.preventDefault();
            runAction(
              () =>
                upsertPaxelMarketChannelAction({
                  merchantName,
                  pickupCity,
                  safetyBuffer: Number(safetyBuffer),
                }),
              "Konfigurasi Paxel Market disimpan dan kuota stok diperbarui.",
            );
          }}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base">Koneksi Paxel Market</h2>
            <Badge tone={paxelChannel ? "success" : "warning"}>
              {paxelChannel ? "Terhubung (Semi-Auto)" : "Belum Dikonfigurasi"}
            </Badge>
          </div>
          <p className="text-xs text-[#3f5f4b]">
            Karena Paxel Market dikelola di aplikasi Paxel Merchant, sistem menghitung kuota aman (<code>Stok Pusat - Buffer</code>) dan memotong batch FEFO secara terpusat tiap order masuk.
          </p>
          <div>
            <FieldLabel>Nama Toko Paxel Merchant</FieldLabel>
            <Input
              required
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Kota Pickup</FieldLabel>
              <Input
                value={pickupCity}
                onChange={(e) => setPickupCity(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Safety Buffer (Unit)</FieldLabel>
              <Input
                type="number"
                min={0}
                value={safetyBuffer}
                onChange={(e) => setSafetyBuffer(e.target.value)}
              />
            </div>
          </div>
          <Button type="submit" disabled={isPending} className="w-full">
            <RefreshCw className="w-4 h-4" />
            Simpan &amp; Hitung Ulang Kuota
          </Button>
        </form>

        {/* Catat Order Paxel Market */}
        <form
          className="lg:col-span-7 rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            runAction(async () => {
              await recordPaxelMarketOrderAction({
                externalOrderId: pmOrderId,
                productId: pmProductId,
                variantId: pmVariantId || null,
                quantity: Number(pmQty),
                customerName: pmName,
                customerPhone: pmPhone,
                city: pmCity,
              });
              setPmOrderId("");
              setPmName("");
              setPmPhone("");
            }, "Order Paxel Market dicatat dan stok batch FEFO terpotong otomatis.");
          }}
        >
          <h2 className="font-semibold text-base">
            Catat Order Masuk dari Paxel Market
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel>ID Order Paxel Merchant *</FieldLabel>
              <Input
                required
                value={pmOrderId}
                onChange={(e) => setPmOrderId(e.target.value)}
                placeholder="PM-2026-001"
              />
            </div>
            <div>
              <FieldLabel>Produk *</FieldLabel>
              <SelectInput
                value={pmProductId}
                onChange={(e) => {
                  setPmProductId(e.target.value);
                  setPmVariantId("");
                }}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Stok: {p.stock})
                  </option>
                ))}
              </SelectInput>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            {selectedProductVariants.length > 0 && (
              <div>
                <FieldLabel>Varian</FieldLabel>
                <SelectInput
                  value={pmVariantId}
                  onChange={(e) => setPmVariantId(e.target.value)}
                >
                  <option value="">-- Pilih Varian --</option>
                  {selectedProductVariants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} (Stok: {v.stock})
                    </option>
                  ))}
                </SelectInput>
              </div>
            )}
            <div>
              <FieldLabel>Jumlah (Qty) *</FieldLabel>
              <Input
                type="number"
                min={1}
                required
                value={pmQty}
                onChange={(e) => setPmQty(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Kota Tujuan *</FieldLabel>
              <Input
                required
                value={pmCity}
                onChange={(e) => setPmCity(e.target.value)}
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel>Nama Pembeli *</FieldLabel>
              <Input
                required
                value={pmName}
                onChange={(e) => setPmName(e.target.value)}
                placeholder="Rina Wijaya"
              />
            </div>
            <div>
              <FieldLabel>No. HP Pembeli *</FieldLabel>
              <Input
                required
                value={pmPhone}
                onChange={(e) => setPmPhone(e.target.value)}
                placeholder="0812..."
              />
            </div>
          </div>

          <Button type="submit" variant="harvest" disabled={isPending || products.length === 0}>
            <Plus className="w-4 h-4" />
            Simpan Order &amp; Potong Stok Pusat
          </Button>
        </form>
      </div>

      {/* Mapping Kuota Produk & Import CSV */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4">
          <h2 className="font-semibold text-base">
            Mapping Produk &amp; Kuota Aman Paxel Market
          </h2>
          <form
            className="flex flex-wrap gap-2 items-end"
            onSubmit={(e) => {
              e.preventDefault();
              runAction(
                () =>
                  mapProductToPaxelMarketAction({
                    productId: mapProductId,
                    externalId,
                  }),
                "Produk berhasil dipetakan ke Paxel Market.",
              );
            }}
          >
            <div className="flex-1 min-w-[180px]">
              <FieldLabel>Produk</FieldLabel>
              <SelectInput
                value={mapProductId}
                onChange={(e) => {
                  const id = e.target.value;
                  setMapProductId(id);
                  const p = products.find((item) => item.id === id);
                  if (p) setExternalId(p.sku);
                }}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </SelectInput>
            </div>
            <div className="w-44">
              <FieldLabel>Kode / Nama di Paxel Market</FieldLabel>
              <Input
                required
                value={externalId}
                onChange={(e) => setExternalId(e.target.value)}
              />
            </div>
            <Button type="submit" size="sm" disabled={isPending || !paxelChannel}>
              Petakan
            </Button>
          </form>

          {mappings.length === 0 ? (
            <p className="text-xs text-[#4b6b56]">
              Belum ada produk dipetakan ke Paxel Market.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#cfe0d2] text-left text-[#4b6b56]">
                    <th className="py-2 pr-3">Produk</th>
                    <th className="py-2 pr-3">ID Paxel Market</th>
                    <th className="py-2 pr-3">Stok Pusat</th>
                    <th className="py-2 pr-3">Kuota Aman App Paxel</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {mappings.map((m) => {
                    const p = products.find((item) => item.id === m.productId);
                    const safeQuota = Math.max(0, (p?.stock ?? 0) - bufferNum);
                    return (
                      <tr key={m.id} className="border-b border-[#e6efe7]">
                        <td className="py-2 pr-3 font-medium">
                          {p?.name ?? m.productId}
                        </td>
                        <td className="py-2 pr-3 font-mono">{m.externalId}</td>
                        <td className="py-2 pr-3">{p?.stock ?? 0}</td>
                        <td className="py-2 pr-3 font-bold text-[#c86d2d]">
                          {safeQuota} unit
                        </td>
                        <td className="py-2">
                          <Badge tone={m.syncStatus === "synced" ? "success" : "warning"}>
                            {m.syncStatus}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* CSV Batch Import */}
        <section className="lg:col-span-5 rounded-xl border border-[#c9dccd] bg-white p-5 space-y-3">
          <h2 className="font-semibold text-base">
            Import Massal Order Paxel Market (CSV)
          </h2>
          <p className="text-xs text-[#3f5f4b]">
            Tempel baris rekap order Paxel Market format:{" "}
            <code>externalOrderId,sku,quantity,customerName,customerPhone,city</code>
          </p>
          <Textarea
            rows={5}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="font-mono text-xs"
          />
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                setFeedback(null);
                try {
                  const res = await importPaxelMarketCsvAction(csvText);
                  setFeedback(
                    `Berhasil import ${res.imported} order.${
                      res.errors.length > 0 ? ` Catatan: ${res.errors.join(" | ")}` : ""
                    }`,
                  );
                } catch (err) {
                  setFeedback(err instanceof Error ? err.message : "Import gagal.");
                }
              })
            }
            className="w-full"
          >
            <Upload className="w-4 h-4" />
            Import &amp; Potong Stok FEFO
          </Button>
        </section>
      </div>

      {/* Log Sync Jobs */}
      <section className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-3">
        <h2 className="font-semibold text-base">Riwayat Sinkronisasi Stok Channel</h2>
        {syncJobs.length === 0 ? (
          <p className="text-xs text-[#4b6b56]">Belum ada riwayat sync.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#cfe0d2] text-left text-[#4b6b56]">
                  <th className="py-2 pr-3">Waktu</th>
                  <th className="py-2 pr-3">Tipe</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {syncJobs.map((job) => (
                  <tr key={job.id} className="border-b border-[#e6efe7]">
                    <td className="py-2 pr-3 text-[#4b6b56]">
                      {formatDateId(job.createdAt)}
                    </td>
                    <td className="py-2 pr-3 font-mono">{job.type}</td>
                    <td className="py-2 pr-3">
                      <Badge tone={job.status === "success" ? "success" : "danger"}>
                        {job.status}
                      </Badge>
                    </td>
                    <td className="py-2 text-[#344d3c]">
                      {String(job.payload?.note ?? job.error ?? "-")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
