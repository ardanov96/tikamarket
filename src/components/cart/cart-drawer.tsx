"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Minus,
  Plus,
  ShoppingBag,
  Snowflake,
  Trash2,
  X,
  AlertTriangle,
  MessageCircle,
} from "lucide-react";
import { useCartStore, type ValidatedCartItemResult } from "@/store/cart";
import { summarizePerishableCart } from "@/lib/cart-utils";
import {
  buildManualOrderWhatsAppMessage,
  buildWhatsAppUrl,
} from "@/lib/contact";
import { STORAGE_LABELS } from "@/lib/labels";
import { resolveTieredUnitPrice } from "@/lib/wholesale";
import { formatRupiah, formatWeight } from "@/lib/utils";

export function CartDrawer() {
  const {
    items,
    isOpen,
    closeCart,
    updateQuantity,
    removeItem,
    syncFromValidation,
  } = useCartStore();
  const [notice, setNotice] = useState<string | null>(null);

  const summary = summarizePerishableCart(items);

  useEffect(() => {
    if (!isOpen || items.length === 0) {
      setNotice(null);
      return;
    }

    let cancelled = false;
    fetch("/api/cart/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: items.map((i) => ({
          cartKey: i.cartKey,
          productId: i.productId,
          variantId: i.variantId ?? null,
          quantity: i.quantity,
        })),
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            hasIssues: boolean;
            items: ValidatedCartItemResult[];
          } | null,
        ) => {
          if (!cancelled && data?.hasIssues) {
            syncFromValidation(data.items);
            setNotice("Stok atau harga disesuaikan dengan ketersediaan terbaru.");
          }
        },
      )
      .catch(() => null);

    return () => {
      cancelled = true;
    };
    // Validasi otomatis tiap kali drawer dibuka
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => (!open ? closeCart() : undefined)}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-[#f4f8f4] shadow-2xl focus:outline-none">
          <div className="flex items-center justify-between border-b border-[#cfe0d2] px-5 py-4 bg-white">
            <Dialog.Title className="flex items-center gap-2 text-base font-bold text-[#163d28]">
              <ShoppingBag className="h-5 w-5 text-[#c86d2d]" />
              Keranjang ({summary.totalItems})
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                aria-label="Tutup keranjang"
                className="rounded-lg p-1.5 text-[#3f5f4b] hover:bg-[#e2efe4] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </Dialog.Close>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4">
            {items.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#e2efe4] text-[#286044]">
                  <ShoppingBag className="h-7 w-7" />
                </div>
                <p className="text-base font-semibold text-[#163d28]">
                  Keranjang masih kosong
                </p>
                <p className="mt-1 text-xs text-[#3f5f4b] max-w-xs">
                  Pilih buah segar, olahan beku, atau kopi Pupuan untuk memulai pesanan.
                </p>
                <Link
                  href="/produk"
                  onClick={closeCart}
                  className="mt-5 inline-flex items-center justify-center rounded-lg bg-[#163d28] px-4 py-2 text-sm font-medium text-white hover:bg-[#286044]"
                >
                  Lihat Katalog
                </Link>
              </div>
            ) : (
              <ul className="space-y-3">
                {items.map((item) => (
                  <li
                    key={item.cartKey}
                    className="flex gap-3 rounded-xl border border-[#cfe0d2] bg-white p-3"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-20 w-20 shrink-0 rounded-lg bg-[#e2efe4] object-cover"
                    />
                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={`/produk/${item.slug}`}
                            onClick={closeCart}
                            className="text-sm font-semibold text-[#163d28] hover:text-[#c86d2d] block truncate"
                          >
                            {item.name}
                          </Link>
                          <p className="text-[11px] text-[#4b6b56]">
                            {item.variantName ? `${item.variantName} · ` : ""}
                            {formatWeight(item.weightGrams)} ·{" "}
                            {STORAGE_LABELS[item.storageType] ?? item.storageType}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.cartKey)}
                          aria-label="Hapus item"
                          className="text-[#8a998e] hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        {(() => {
                          const tiered = resolveTieredUnitPrice(
                            item.priceIdr,
                            item.quantity,
                            item.wholesaleTiers,
                          );
                          return (
                            <div>
                              <span className="text-sm font-bold text-[#163d28]">
                                {formatRupiah(tiered.unitPriceIdr * item.quantity)}
                              </span>
                              {tiered.appliedTier && (
                                <span className="block text-[10px] font-semibold text-emerald-700">
                                  Grosir −{tiered.appliedTier.discountPercent}%
                                </span>
                              )}
                            </div>
                          );
                        })()}
                        <div className="flex items-center gap-1 rounded-lg border border-[#c9dccd] bg-[#f4f8f4] px-1 py-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.cartKey, item.quantity - 1)
                            }
                            aria-label="Kurangi jumlah"
                            className="rounded p-1 text-[#3f5f4b] hover:bg-[#e2efe4] cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-6 text-center text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.cartKey, item.quantity + 1)
                            }
                            disabled={item.quantity >= item.stock}
                            aria-label="Tambah jumlah"
                            className="rounded p-1 text-[#3f5f4b] hover:bg-[#e2efe4] disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {items.length > 0 && (
            <div className="space-y-3 border-t border-[#cfe0d2] bg-white p-5">
              {notice && (
                <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
                  {notice}
                </div>
              )}

              {summary.hasColdItems && (
                <div className="flex items-start gap-2 rounded-lg bg-sky-50 border border-sky-200 px-3 py-2 text-xs text-sky-900">
                  <Snowflake className="h-4 w-4 shrink-0 text-sky-600 mt-0.5" />
                  <span>
                    Termasuk estimasi kemasan thermal &amp; ice gel (+
                    <strong>{formatWeight(summary.coldPackagingWeightGrams)}</strong>).
                  </span>
                </div>
              )}

              {!summary.supportsDomesticPaxel && (
                <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                  <span>
                    Ada produk yang hanya melayani pengiriman area Bali.
                  </span>
                </div>
              )}

              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-[#4b6b56]">
                  <span>Total Berat Kirim</span>
                  <span>{formatWeight(summary.totalShippingWeightGrams)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#dfece1] text-base font-bold text-[#163d28]">
                  <span>Subtotal</span>
                  <span>{formatRupiah(summary.subtotalIdr)}</span>
                </div>
              </div>

              <Link
                href="/checkout"
                onClick={closeCart}
                className="flex h-10 w-full items-center justify-center rounded-lg bg-[#c86d2d] px-4 text-sm font-semibold text-white hover:opacity-95 transition"
              >
                Lanjut ke Checkout
              </Link>

              <a
                href={buildWhatsAppUrl(
                  buildManualOrderWhatsAppMessage({
                    items,
                    subtotalIdr: summary.subtotalIdr,
                    totalShippingWeightGrams: summary.totalShippingWeightGrams,
                    hasColdItems: summary.hasColdItems,
                  }),
                )}
                target="_blank"
                rel="noreferrer"
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#286044] bg-white px-4 text-sm font-semibold text-[#163d28] hover:bg-[#f2f7f3] transition"
              >
                <MessageCircle className="h-4 w-4 text-[#25D366]" />
                Pesan Manual via WhatsApp
              </a>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
