"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Product, ProductVariant } from "@/db/schema";
import { createManualOrderAction } from "@/app/admin/orders/actions";
import { Button } from "@/components/ui/button";
import {
  FieldLabel,
  Input,
  SelectInput,
  Textarea,
} from "@/components/ui/form-controls";
import { formatRupiah } from "@/lib/utils";

interface DraftItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export function ManualOrderForm({
  products,
  variants,
}: {
  products: Product[];
  variants: ProductVariant[];
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [channelType, setChannelType] = useState<"whatsapp" | "manual">("whatsapp");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("Denpasar");
  const [province, setProvince] = useState("Bali");
  const [postalCode, setPostalCode] = useState("80234");
  const [shippingSegment, setShippingSegment] = useState<
    "local_instant" | "domestic_perishable"
  >("local_instant");
  const [courierCode, setCourierCode] = useState("gojek");
  const [courierService, setCourierService] = useState("instant");
  const [shippingCostIdr, setShippingCostIdr] = useState("20000");
  const [packagingFeeIdr, setPackagingFeeIdr] = useState("0");
  const [paymentStatus, setPaymentStatus] = useState<"paid" | "pending">("paid");
  const [notes, setNotes] = useState("");

  const firstProduct = products[0];
  const firstVariants = firstProduct
    ? variants.filter((v) => v.productId === firstProduct.id)
    : [];

  const [items, setItems] = useState<DraftItem[]>(
    firstProduct
      ? [
          {
            productId: firstProduct.id,
            variantId: firstVariants[0]?.id ?? "",
            quantity: 1,
          },
        ]
      : [],
  );

  function addRow() {
    if (!firstProduct) return;
    setItems((prev) => [
      ...prev,
      {
        productId: firstProduct.id,
        variantId: firstVariants[0]?.id ?? "",
        quantity: 1,
      },
    ]);
  }

  function updateRow(idx: number, patch: Partial<DraftItem>) {
    setItems((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)),
    );
  }

  function removeRow(idx: number) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  const subtotal = items.reduce((sum, item) => {
    const p = products.find((x) => x.id === item.productId);
    const v = item.variantId
      ? variants.find((x) => x.id === item.variantId)
      : undefined;
    const price = v ? v.priceIdr : p?.basePriceIdr ?? 0;
    return sum + price * item.quantity;
  }, 0);

  const grandTotal =
    subtotal + (Number(shippingCostIdr) || 0) + (Number(packagingFeeIdr) || 0);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        await createManualOrderAction({
          channelType,
          customerName,
          customerPhone,
          address,
          city,
          province,
          postalCode,
          shippingSegment,
          courierCode,
          courierService,
          shippingCostIdr: Number(shippingCostIdr) || 0,
          packagingFeeIdr: Number(packagingFeeIdr) || 0,
          paymentStatus,
          notes,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId || null,
            quantity: i.quantity,
          })),
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal membuat order.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 space-y-5">
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        <section className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4">
          <h2 className="font-semibold text-base">Data Pembeli &amp; Sumber</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel>Sumber Order</FieldLabel>
              <SelectInput
                value={channelType}
                onChange={(e) =>
                  setChannelType(e.target.value as "whatsapp" | "manual")
                }
              >
                <option value="whatsapp">WhatsApp Business</option>
                <option value="manual">Order Langsung / Offline</option>
              </SelectInput>
            </div>
            <div>
              <FieldLabel>Status Pembayaran</FieldLabel>
              <SelectInput
                value={paymentStatus}
                onChange={(e) =>
                  setPaymentStatus(e.target.value as "paid" | "pending")
                }
              >
                <option value="paid">Lunas (Sudah Transfer)</option>
                <option value="pending">Menunggu Pembayaran</option>
              </SelectInput>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel>Nama Pembeli *</FieldLabel>
              <Input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Dewi Lestari"
              />
            </div>
            <div>
              <FieldLabel>No. WhatsApp / HP *</FieldLabel>
              <Input
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="081234567890"
              />
            </div>
          </div>

          <div>
            <FieldLabel>Alamat Lengkap *</FieldLabel>
            <Textarea
              required
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel>Kota *</FieldLabel>
              <Input
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Provinsi *</FieldLabel>
              <Input
                required
                value={province}
                onChange={(e) => setProvince(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Kode Pos *</FieldLabel>
              <Input
                required
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base">Pilih Produk (Stok FEFO)</h2>
            <Button type="button" size="sm" variant="outline" onClick={addRow}>
              <Plus className="w-3.5 h-3.5" /> Tambah Item
            </Button>
          </div>

          <div className="space-y-3">
            {items.map((row, idx) => {
              const rowVariants = variants.filter(
                (v) => v.productId === row.productId,
              );
              return (
                <div
                  key={idx}
                  className="grid sm:grid-cols-12 gap-2 items-end border-b border-[#e6efe7] pb-3"
                >
                  <div className={rowVariants.length > 0 ? "sm:col-span-5" : "sm:col-span-8"}>
                    <FieldLabel>Produk</FieldLabel>
                    <SelectInput
                      value={row.productId}
                      onChange={(e) => {
                        const nextProdId = e.target.value;
                        const nextVars = variants.filter(
                          (v) => v.productId === nextProdId,
                        );
                        updateRow(idx, {
                          productId: nextProdId,
                          variantId: nextVars[0]?.id ?? "",
                        });
                      }}
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (Stok: {p.stock})
                        </option>
                      ))}
                    </SelectInput>
                  </div>
                  {rowVariants.length > 0 && (
                    <div className="sm:col-span-3">
                      <FieldLabel>Varian</FieldLabel>
                      <SelectInput
                        value={row.variantId}
                        onChange={(e) =>
                          updateRow(idx, { variantId: e.target.value })
                        }
                      >
                        {rowVariants.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name} ({v.stock})
                          </option>
                        ))}
                      </SelectInput>
                    </div>
                  )}
                  <div className="sm:col-span-3">
                    <FieldLabel>Qty</FieldLabel>
                    <Input
                      type="number"
                      min={1}
                      required
                      value={row.quantity}
                      onChange={(e) =>
                        updateRow(idx, { quantity: Number(e.target.value) || 1 })
                      }
                    />
                  </div>
                  <div className="sm:col-span-1">
                    {items.length > 1 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => removeRow(idx)}
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <div className="lg:col-span-5 space-y-5">
        <section className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4">
          <h2 className="font-semibold text-base">Pengiriman &amp; Total</h2>
          <div>
            <FieldLabel>Segmen Pengiriman</FieldLabel>
            <SelectInput
              value={shippingSegment}
              onChange={(e) => {
                const seg = e.target.value as
                  | "local_instant"
                  | "domestic_perishable";
                setShippingSegment(seg);
                if (seg === "domestic_perishable") {
                  setCourierCode("paxel");
                  setCourierService("sameday");
                } else {
                  setCourierCode("gojek");
                  setCourierService("instant");
                }
              }}
            >
              <option value="local_instant">Dalam Bali (Instant / Same-Day)</option>
              <option value="domestic_perishable">Luar Kota (Paxel)</option>
            </SelectInput>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Kurir</FieldLabel>
              <Input
                value={courierCode}
                onChange={(e) => setCourierCode(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Layanan</FieldLabel>
              <Input
                value={courierService}
                onChange={(e) => setCourierService(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Ongkos Kirim (IDR)</FieldLabel>
              <Input
                type="number"
                min={0}
                value={shippingCostIdr}
                onChange={(e) => setShippingCostIdr(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Kemasan Dingin (IDR)</FieldLabel>
              <Input
                type="number"
                min={0}
                value={packagingFeeIdr}
                onChange={(e) => setPackagingFeeIdr(e.target.value)}
              />
            </div>
          </div>
          <div>
            <FieldLabel>Catatan</FieldLabel>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Transfer BCA / request jam kirim"
            />
          </div>

          <div className="border-t border-[#dfece1] pt-3 space-y-1 text-xs">
            <div className="flex justify-between">
              <span>Subtotal Produk</span>
              <span>{formatRupiah(subtotal)}</span>
            </div>
            <div className="flex justify-between font-bold text-base pt-1">
              <span>Total</span>
              <span>{formatRupiah(grandTotal)}</span>
            </div>
          </div>

          <Button
            type="submit"
            variant="harvest"
            size="lg"
            disabled={isPending || items.length === 0}
            className="w-full"
          >
            {isPending ? "Menyimpan..." : "Simpan Order & Potong Stok"}
          </Button>
        </section>
      </div>
    </form>
  );
}
