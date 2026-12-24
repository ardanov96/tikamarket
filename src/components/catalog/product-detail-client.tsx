"use client";

import { useState } from "react";
import {
  Check,
  Clock,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Snowflake,
  Sun,
  Truck,
} from "lucide-react";
import type { PublicProductItem } from "@/lib/catalog";
import {
  buildManualOrderWhatsAppMessage,
  buildWhatsAppUrl,
} from "@/lib/contact";
import { STORAGE_LABELS } from "@/lib/labels";
import { useCartStore } from "@/store/cart";
import { formatDateId, formatRupiah, formatWeight } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/form-controls";

export function ProductDetailClient({ item }: { item: PublicProductItem }) {
  const { product, images, variants, earliestExpiry, latestHarvest } = item;
  const addItem = useCartStore((s) => s.addItem);

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    variants[0]?.id ?? null,
  );
  const [selectedImage, setSelectedImage] = useState<string>(
    images[0]?.url ?? "/images/manggis-pupuan.jpg",
  );
  const [quantity, setQuantity] = useState(1);

  const activeVariant = variants.find((v) => v.id === selectedVariantId) ?? null;
  const activePrice = activeVariant ? activeVariant.priceIdr : product.basePriceIdr;
  const activeWeight = activeVariant ? activeVariant.weightGrams : product.weightGrams;
  const activeStock = activeVariant ? activeVariant.stock : product.stock;
  const activeSku = activeVariant ? activeVariant.sku : product.sku;

  function handleAddToCart() {
    if (activeStock <= 0) return;
    addItem(
      {
        cartKey: activeVariant
          ? `variant:${activeVariant.id}`
          : `product:${product.id}`,
        productId: product.id,
        variantId: activeVariant?.id ?? null,
        slug: product.slug,
        name: product.name,
        variantName: activeVariant?.name ?? null,
        sku: activeSku,
        image: selectedImage,
        priceIdr: activePrice,
        weightGrams: activeWeight,
        packagingWeightGrams: product.packagingWeightGrams,
        requiresColdPackaging: product.requiresColdPackaging,
        storageType: product.storageType,
        shelfLifeDays: product.shelfLifeDays,
        allowedCourierSegments: product.allowedCourierSegments,
        stock: activeStock,
      },
      quantity,
    );
  }

  return (
    <div className="grid lg:grid-cols-12 gap-8 items-start">
      {/* Galeri Foto */}
      <div className="lg:col-span-6 space-y-3">
        <div className="aspect-[4/3] rounded-2xl border border-[#cfe0d2] bg-[#e2efe4] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selectedImage}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        </div>
        {images.length > 1 && (
          <div className="grid grid-cols-4 gap-2">
            {images.map((img) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setSelectedImage(img.url)}
                className={`aspect-[4/3] rounded-lg overflow-hidden border-2 cursor-pointer ${
                  selectedImage === img.url
                    ? "border-[#c86d2d]"
                    : "border-transparent"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt={img.alt ?? product.name}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Info Produk & Pemilih Varian */}
      <div className="lg:col-span-6 space-y-5 rounded-2xl border border-[#cfe0d2] bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{product.category}</Badge>
          <Badge
            tone={
              product.storageType === "frozen"
                ? "info"
                : product.storageType === "chiller"
                  ? "success"
                  : "neutral"
            }
          >
            {product.storageType === "ambient" ? (
              <Sun className="w-3 h-3 mr-1" />
            ) : (
              <Snowflake className="w-3 h-3 mr-1" />
            )}
            {STORAGE_LABELS[product.storageType] ?? product.storageType}
          </Badge>
          <Badge tone="warning">
            <Clock className="w-3 h-3 mr-1" />
            Tahan {product.shelfLifeDays} hari
          </Badge>
        </div>

        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#163d28]">
            {product.name}
          </h1>
          <p className="text-xs text-[#4b6b56] mt-1">
            Asal: {product.origin} · SKU: <span className="font-mono">{activeSku}</span>
          </p>
        </div>

        <div className="flex items-baseline gap-3">
          <span className="text-3xl font-bold text-[#163d28]">
            {formatRupiah(activePrice)}
          </span>
          <span className="text-xs text-[#3f5f4b]">
            / {formatWeight(activeWeight)} (stok aktif: {activeStock})
          </span>
        </div>

        {product.description && (
          <p className="text-sm text-[#344d3c] leading-relaxed">
            {product.description}
          </p>
        )}

        {variants.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#163d28]">Pilih Kemasan / Varian:</p>
            <div className="flex flex-wrap gap-2">
              {variants.map((v) => {
                const selected = v.id === activeVariant?.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariantId(v.id);
                      setQuantity(1);
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium transition cursor-pointer flex items-center gap-1.5 ${
                      selected
                        ? "border-[#163d28] bg-[#163d28] text-white"
                        : "border-[#c5d9c9] bg-[#f4f8f4] text-[#163d28] hover:border-[#286044]"
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                    <span>{v.name}</span>
                    <span className="opacity-75">({v.stock})</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Info Kesegaran & Pengiriman */}
        <div className="rounded-xl bg-[#f4f8f4] border border-[#d2e3d5] p-4 space-y-1.5 text-xs text-[#344d3c]">
          <div className="flex items-center gap-2 font-semibold text-[#163d28]">
            <Truck className="w-4 h-4 text-[#286044]" />
            Kesegaran &amp; Pengiriman
          </div>
          {latestHarvest && (
            <p>
              Panen terbaru: <strong>{formatDateId(latestHarvest)}</strong>
              {earliestExpiry && (
                <> · Baik dikonsumsi s/d <strong>{formatDateId(earliestExpiry)}</strong></>
              )}
            </p>
          )}
          <p>
            {product.requiresColdPackaging
              ? `Dikemas dengan thermal bag & ice gel (+${formatWeight(product.packagingWeightGrams)}).`
              : `Dikemas dengan kardus pelindung (+${formatWeight(product.packagingWeightGrams)}).`}
          </p>
          <p>
            Kurir:{" "}
            {product.allowedCourierSegments.includes("local_instant") &&
              "GoSend / GrabExpress (Bali)"}
            {product.allowedCourierSegments.includes("local_instant") &&
              product.allowedCourierSegments.includes("domestic_perishable") &&
              " · "}
            {product.allowedCourierSegments.includes("domestic_perishable") &&
              "Paxel (Luar Kota)"}
          </p>
        </div>

        {/* Qty & Tambah Keranjang */}
        <div className="flex items-center gap-3 pt-2">
          <div className="flex items-center gap-2 rounded-xl border border-[#c5d9c9] bg-[#f4f8f4] px-2 py-1.5">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1}
              className="p-1 rounded hover:bg-[#e2efe4] disabled:opacity-40 cursor-pointer"
              aria-label="Kurangi"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="min-w-8 text-center text-sm font-bold">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() =>
                setQuantity((q) => Math.min(Math.max(1, activeStock), q + 1))
              }
              disabled={quantity >= activeStock}
              className="p-1 rounded hover:bg-[#e2efe4] disabled:opacity-40 cursor-pointer"
              aria-label="Tambah"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <Button
            type="button"
            variant="harvest"
            size="lg"
            disabled={activeStock <= 0}
            onClick={handleAddToCart}
            className="flex-1"
          >
            <ShoppingBag className="w-4 h-4" />
            {activeStock > 0 ? "Tambah ke Keranjang" : "Stok Habis"}
          </Button>
        </div>

        <a
          href={buildWhatsAppUrl(
            buildManualOrderWhatsAppMessage({
              items: [
                {
                  name: product.name,
                  variantName: activeVariant?.name ?? null,
                  quantity,
                  priceIdr: activePrice,
                  weightGrams: activeWeight,
                },
              ],
              subtotalIdr: activePrice * quantity,
              totalShippingWeightGrams:
                activeWeight * quantity + product.packagingWeightGrams,
              hasColdItems:
                product.requiresColdPackaging || product.storageType !== "ambient",
            }),
          )}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#25D366]/50 bg-[#f4f8f4] px-4 py-2.5 text-center text-xs sm:text-sm font-semibold text-[#163d28] hover:bg-[#edf8f0] transition"
        >
          <MessageCircle className="w-4 h-4 shrink-0 text-[#25D366]" />
          Pesan Manual via WhatsApp
        </a>
      </div>
    </div>
  );
}
