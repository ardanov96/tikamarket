"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  Loader2,
  MessageCircle,
  ShieldCheck,
  Snowflake,
  Tag,
  Truck,
  X,
} from "lucide-react";
import { useCartStore } from "@/store/cart";
import { summarizePerishableCart } from "@/lib/cart-utils";
import {
  buildManualOrderWhatsAppMessage,
  buildWhatsAppUrl,
} from "@/lib/contact";
import {
  getAvailableDeliveryDates,
  type DeliveryDateOption,
} from "@/lib/delivery-schedule";
import { COLD_PACKAGING_FEE_IDR } from "@/lib/pricing";
import { trackBeginCheckout } from "@/lib/analytics/pixel";
import { resolveTieredUnitPrice } from "@/lib/wholesale";
import type { ShippingRateOption, ShippingSegment } from "@/lib/shipping/base";
import { formatRupiah, formatWeight } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FieldLabel, Input, Textarea } from "@/components/ui/form-controls";

const BaliMapPicker = dynamic(
  () =>
    import("@/components/checkout/bali-map-picker").then(
      (mod) => mod.BaliMapPicker,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 w-full rounded-xl border border-[#c5d9c9] bg-[#e2efe4] flex items-center justify-center text-xs text-[#3f5f4b]">
        Memuat peta Bali...
      </div>
    ),
  },
);

export interface CheckoutPrefill {
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  address?: string;
  district?: string;
  city?: string;
  province?: string;
  postalCode?: string;
  lat?: number;
  lng?: number;
}

export interface SavedAddressOption {
  id: string;
  label: string;
  recipientName: string;
  recipientPhone: string;
  address: string;
  district: string;
  city: string;
  province: string;
  postalCode: string;
  lat?: number;
  lng?: number;
}

export function CheckoutClient({
  prefill,
  savedAddresses = [],
  initialDeliveryOptions,
}: {
  prefill?: CheckoutPrefill | null;
  savedAddresses?: SavedAddressOption[];
  initialDeliveryOptions?: DeliveryDateOption[];
} = {}) {
  const router = useRouter();
  const { items, clearCart } = useCartStore();
  const [mounted, setMounted] = useState(false);
  const summary = summarizePerishableCart(items);
  const deliveryOptions =
    initialDeliveryOptions && initialDeliveryOptions.length > 0
      ? initialDeliveryOptions
      : getAvailableDeliveryDates();

  useEffect(() => {
    setMounted(true);
  }, []);

  const [segment, setSegment] = useState<ShippingSegment>("domestic_perishable");
  const [scheduledDeliveryDate, setScheduledDeliveryDate] = useState<string>(
    () => deliveryOptions[0]?.date ?? "",
  );

  useEffect(() => {
    if (mounted && !summary.supportsDomesticPaxel) {
      setSegment("local_instant");
    }
  }, [mounted, summary.supportsDomesticPaxel]);
  const [customerName, setCustomerName] = useState(prefill?.customerName ?? "");
  const [customerPhone, setCustomerPhone] = useState(prefill?.customerPhone ?? "");
  const [customerEmail, setCustomerEmail] = useState(prefill?.customerEmail ?? "");
  const [address, setAddress] = useState(prefill?.address ?? "");
  const [district, setDistrict] = useState(prefill?.district ?? "");
  const [city, setCity] = useState(prefill?.city || "Denpasar");
  const [province, setProvince] = useState(prefill?.province || "Bali");
  const [postalCode, setPostalCode] = useState(prefill?.postalCode || "80234");
  const [coords, setCoords] = useState({
    lat: prefill?.lat ?? -8.6705,
    lng: prefill?.lng ?? 115.2126,
  });
  const [notes, setNotes] = useState("");

  const [rates, setRates] = useState<ShippingRateOption[]>([]);
  const [selectedRateKey, setSelectedRateKey] = useState<string>("");
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [cutoffNotice, setCutoffNotice] = useState<string | null>(null);
  const [loadingRates, setLoadingRates] = useState(false);
  const [rateError, setRateError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [voucherInput, setVoucherInput] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<{
    code: string;
    description: string;
    discountIdr: number;
  } | null>(null);
  const [voucherLoading, setVoucherLoading] = useState(false);
  const [voucherError, setVoucherError] = useState<string | null>(null);

  const fetchRates = useCallback(async () => {
    if (items.length === 0) return;
    if (segment === "domestic_perishable" && postalCode.trim().length < 5) {
      setRates([]);
      setRateError("Masukkan kode pos 5 digit tujuan untuk cek ongkir Paxel.");
      return;
    }

    setLoadingRates(true);
    setRateError(null);
    try {
      const res = await fetch("/api/shipping/rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          segment,
          postalCode: postalCode.trim(),
          lat: segment === "local_instant" ? coords.lat : undefined,
          lng: segment === "local_instant" ? coords.lng : undefined,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId ?? null,
            quantity: i.quantity,
          })),
        }),
      });
      const data = (await res.json()) as {
        rates?: ShippingRateOption[];
        distanceKm?: number | null;
        cutoffNotice?: string;
        error?: string;
      };
      if (!res.ok) {
        setRates([]);
        setSelectedRateKey("");
        setRateError(data.error ?? "Gagal menghitung ongkos kirim.");
        return;
      }
      const list = data.rates ?? [];
      setRates(list);
      setDistanceKm(data.distanceKm ?? null);
      setCutoffNotice(data.cutoffNotice ?? null);
      if (list.length > 0) {
        setSelectedRateKey(`${list[0].courierCode}:${list[0].courierService}`);
      } else {
        setSelectedRateKey("");
        setRateError("Tidak ada layanan kurir tersedia untuk tujuan ini.");
      }
    } catch {
      setRateError("Koneksi gagal saat mengecek ongkos kirim.");
    } finally {
      setLoadingRates(false);
    }
  }, [items, segment, postalCode, coords]);

  useEffect(() => {
    if (!mounted) return;
    fetchRates();
  }, [mounted, fetchRates]);

  if (!mounted) {
    return (
      <div className="rounded-2xl border border-[#cfe0d2] bg-white p-10 text-center text-sm text-[#3f5f4b]">
        Memuat keranjang checkout...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#bfd4c3] bg-white p-10 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#163d28]">
          Keranjang Belanja Kosong
        </h1>
        <p className="text-sm text-[#3f5f4b]">
          Tambahkan hasil perkebunan segar Pupuan terlebih dahulu sebelum checkout.
        </p>
        <Link
          href="/produk"
          className="inline-flex items-center justify-center rounded-xl bg-[#163d28] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#286044]"
        >
          Lihat Katalog Panen
        </Link>
      </div>
    );
  }

  const selectedRate =
    rates.find(
      (r) => `${r.courierCode}:${r.courierService}` === selectedRateKey,
    ) ?? null;
  const packagingFeeIdr = summary.hasColdItems ? COLD_PACKAGING_FEE_IDR : 0;
  const shippingCostIdr = selectedRate?.priceIdr ?? 0;
  const discountIdr = appliedVoucher?.discountIdr ?? 0;
  const grandTotalIdr = Math.max(
    0,
    summary.subtotalIdr + packagingFeeIdr + shippingCostIdr - discountIdr,
  );

  async function handleApplyVoucher(codeOverride?: string) {
    const code = (codeOverride ?? voucherInput).trim().toUpperCase();
    if (!code) return;
    setVoucherLoading(true);
    setVoucherError(null);
    try {
      const res = await fetch("/api/vouchers/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          subtotalIdr: summary.subtotalIdr,
          shippingCostIdr,
        }),
      });
      const data = (await res.json()) as {
        valid?: boolean;
        code?: string;
        description?: string;
        discountIdr?: number;
        error?: string;
      };
      if (!res.ok || !data.valid || !data.code) {
        setAppliedVoucher(null);
        setVoucherError(data.error ?? "Voucher tidak valid.");
        return;
      }
      setAppliedVoucher({
        code: data.code,
        description: data.description ?? "Diskon Promo",
        discountIdr: data.discountIdr ?? 0,
      });
      setVoucherInput(data.code);
    } catch {
      setVoucherError("Gagal memeriksa kode voucher.");
    } finally {
      setVoucherLoading(false);
    }
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRate) {
      setSubmitError("Pilih layanan kurir pengiriman terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    trackBeginCheckout({ valueIdr: grandTotalIdr, itemCount: summary.totalItems });
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          shippingSegment: segment,
          address,
          district,
          city,
          province,
          postalCode,
          lat: segment === "local_instant" ? coords.lat : undefined,
          lng: segment === "local_instant" ? coords.lng : undefined,
          courierCode: selectedRate.courierCode,
          courierService: selectedRate.courierService,
          scheduledDeliveryDate: scheduledDeliveryDate || undefined,
          voucherCode: appliedVoucher?.code || undefined,
          notes,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId ?? null,
            quantity: i.quantity,
          })),
        }),
      });
      const data = (await res.json()) as {
        orderNumber?: string;
        paymentUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.paymentUrl) {
        setSubmitError(data.error ?? "Gagal memproses pesanan.");
        return;
      }

      clearCart();
      if (data.paymentUrl.startsWith("http")) {
        window.location.href = data.paymentUrl;
      } else {
        router.push(data.paymentUrl);
      }
    } catch {
      setSubmitError("Terjadi kesalahan jaringan saat checkout.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleCheckout} className="grid lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 space-y-6">
        {/* Segmen Pengiriman */}
        <section className="rounded-2xl border border-[#cfe0d2] bg-white p-4 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-[#163d28]">
            Area Pengiriman
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setSegment("local_instant");
                setProvince("Bali");
                setCity("Denpasar");
                setPostalCode("80234");
              }}
              className={`rounded-xl border p-4 text-left transition cursor-pointer ${
                segment === "local_instant"
                  ? "border-[#163d28] bg-[#f4f8f5]"
                  : "border-[#c9dccd] hover:border-[#286044]"
              }`}
            >
              <div className="font-semibold text-sm text-[#163d28]">
                Dalam Bali (Instant / Same-Day)
              </div>
              <p className="text-xs text-[#3f5f4b] mt-1">
                GoSend / GrabExpress langsung pakai pin peta lokasi.
              </p>
            </button>

            <button
              type="button"
              disabled={!summary.supportsDomesticPaxel}
              onClick={() => {
                setSegment("domestic_perishable");
                if (province === "Bali") {
                  setProvince("DKI Jakarta");
                  setCity("Jakarta Selatan");
                  setPostalCode("12190");
                }
              }}
              className={`rounded-xl border p-4 text-left transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                segment === "domestic_perishable"
                  ? "border-[#163d28] bg-[#f4f8f5]"
                  : "border-[#c9dccd] hover:border-[#286044]"
              }`}
            >
              <div className="font-semibold text-sm text-[#163d28]">
                Luar Kota / Nasional (Paxel)
              </div>
              <p className="text-xs text-[#3f5f4b] mt-1">
                Paxel Same-Day, Next-Day &amp; Cold-Chain (Chiller/Frozen).
              </p>
            </button>
          </div>

          {cutoffNotice && (
            <p className="text-xs text-[#344d3c] bg-[#f4f8f4] border border-[#d2e3d5] rounded-lg px-3 py-2">
              {cutoffNotice}
            </p>
          )}

          {/* Pilih Tanggal Kirim */}
          <div className="space-y-2 pt-2 border-t border-[#e6efe7]">
            <FieldLabel className="mb-1 flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5 text-[#286044]" />
              Pilih Jadwal Tanggal Kirim (Senin–Sabtu)
            </FieldLabel>
            <div className="flex flex-wrap gap-2">
              {deliveryOptions.map((opt) => {
                const selected = scheduledDeliveryDate === opt.date;
                return (
                  <button
                    key={opt.date}
                    type="button"
                    onClick={() => setScheduledDeliveryDate(opt.date)}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium transition cursor-pointer ${
                      selected
                        ? "border-[#163d28] bg-[#163d28] text-white"
                        : "border-[#c5d9c9] bg-[#f4f8f4] text-[#163d28] hover:border-[#286044]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Data Penerima & Alamat */}
        <section className="rounded-2xl border border-[#cfe0d2] bg-white p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#163d28]">
              Alamat Penerima
            </h2>
            {savedAddresses.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setCustomerName(addr.recipientName);
                      setCustomerPhone(addr.recipientPhone);
                      setAddress(addr.address);
                      setDistrict(addr.district);
                      setCity(addr.city);
                      setProvince(addr.province);
                      setPostalCode(addr.postalCode);
                      if (addr.lat && addr.lng) {
                        setCoords({ lat: addr.lat, lng: addr.lng });
                      }
                      if (
                        addr.province.toLowerCase() !== "bali" &&
                        summary.supportsDomesticPaxel
                      ) {
                        setSegment("domestic_perishable");
                      } else if (addr.province.toLowerCase() === "bali") {
                        setSegment("local_instant");
                      }
                    }}
                    className="rounded-full border border-[#bfd4c3] bg-[#f4f8f4] px-2.5 py-1 text-[11px] font-semibold text-[#163d28] hover:bg-[#e2efe4] cursor-pointer"
                  >
                    Pakai: {addr.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel>Nama Penerima *</FieldLabel>
              <Input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Putu Arya"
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
            <FieldLabel>Email (opsional, untuk notifikasi status)</FieldLabel>
            <Input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="nama@email.com"
            />
          </div>

          <div>
            <FieldLabel>Alamat Lengkap (Jalan, Nomor Rumah, Patokan) *</FieldLabel>
            <Textarea
              required
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Jl. Raya Puputan No. 12, Renon"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <FieldLabel>Kecamatan</FieldLabel>
              <Input
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="Denpasar Selatan"
              />
            </div>
            <div>
              <FieldLabel>Kota / Kabupaten *</FieldLabel>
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

          {segment === "local_instant" && (
            <div className="pt-2 space-y-2">
              <BaliMapPicker
                lat={coords.lat}
                lng={coords.lng}
                onChange={setCoords}
              />
              {distanceKm !== null && (
                <p className="text-[11px] text-[#3f5f4b]">
                  Estimasi jarak dari titik pengiriman Pupuan/Bali:{" "}
                  <strong>{distanceKm} km</strong>
                </p>
              )}
            </div>
          )}

          <div>
            <FieldLabel>Catatan Pengiriman (opsional)</FieldLabel>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Titip di satpam / pilih buah agak matang..."
            />
          </div>
        </section>

        {/* Pilih Kurir */}
        <section className="rounded-2xl border border-[#cfe0d2] bg-white p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#163d28]">
              Pilih Kurir
            </h2>
            {rateError && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={fetchRates}
                disabled={loadingRates}
              >
                Coba Lagi
              </Button>
            )}
          </div>

          {rateError && (
            <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{rateError}</span>
            </div>
          )}

          {loadingRates ? (
            <div className="flex items-center gap-2 text-xs text-[#3f5f4b] py-4">
              <Loader2 className="w-4 h-4 animate-spin" />
              Mencari tarif kurir tersedia...
            </div>
          ) : (
            <div className="space-y-2.5">
              {rates.map((rate) => {
                const key = `${rate.courierCode}:${rate.courierService}`;
                const selected = key === selectedRateKey;
                return (
                  <label
                    key={key}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 cursor-pointer transition ${
                      selected
                        ? "border-[#163d28] bg-[#f4f8f5]"
                        : "border-[#c9dccd] hover:border-[#286044]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="courier"
                        checked={selected}
                        onChange={() => setSelectedRateKey(key)}
                      />
                      <div>
                        <div className="text-sm font-semibold text-[#163d28] flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <Truck className="w-4 h-4 shrink-0 text-[#286044]" />
                          <span>{rate.serviceLabel}</span>
                          {rate.supportsColdChain && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-800">
                              <Snowflake className="w-3 h-3" /> Cold-Chain
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#4b6b56]">
                          Estimasi tiba: {rate.etdLabel}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-sm font-bold text-[#163d28]">
                      {formatRupiah(rate.priceIdr)}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Ringkasan Pesanan */}
      <aside className="lg:col-span-5 rounded-2xl border border-[#cfe0d2] bg-white p-4 sm:p-6 space-y-5 lg:sticky lg:top-20">
        <h2 className="text-base font-bold text-[#163d28]">
          Ringkasan Pesanan
        </h2>

        <ul className="space-y-3 border-b border-[#dfece1] pb-4">
          {items.map((item) => {
            const tiered = resolveTieredUnitPrice(
              item.priceIdr,
              item.quantity,
              item.wholesaleTiers,
            );
            return (
              <li
                key={item.cartKey}
                className="flex items-start justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#163d28]">{item.name}</p>
                  <p className="text-[#4b6b56]">
                    {item.variantName ? `${item.variantName} · ` : ""}
                    {item.quantity}x ({formatWeight(item.weightGrams * item.quantity)})
                    {tiered.appliedTier && (
                      <span className="ml-1.5 font-semibold text-emerald-700">
                        · Grosir −{tiered.appliedTier.discountPercent}%
                      </span>
                    )}
                  </p>
                </div>
                <span className="font-semibold text-[#163d28]">
                  {formatRupiah(tiered.unitPriceIdr * item.quantity)}
                </span>
              </li>
            );
          })}
        </ul>

        {/* Kode Voucher */}
        <div className="space-y-2 border-b border-[#dfece1] pb-4">
          <FieldLabel className="mb-1 flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-[#286044]" />
            Punya Kode Voucher?
          </FieldLabel>
          {appliedVoucher ? (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              <div className="min-w-0">
                <strong className="font-mono">{appliedVoucher.code}</strong>
                <p className="text-[11px] text-emerald-800 truncate">
                  {appliedVoucher.description} (−{formatRupiah(appliedVoucher.discountIdr)})
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAppliedVoucher(null);
                  setVoucherError(null);
                }}
                aria-label="Hapus voucher"
                className="rounded p-1 hover:bg-emerald-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Input
                value={voucherInput}
                onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                placeholder="Contoh: PUPUANSEGAR"
                className="uppercase font-mono"
              />
              <Button
                type="button"
                variant="outline"
                disabled={voucherLoading || !voucherInput.trim()}
                onClick={() => handleApplyVoucher()}
                className="shrink-0"
              >
                {voucherLoading ? "..." : "Pakai"}
              </Button>
            </div>
          )}
          {voucherError && (
            <p className="text-[11px] text-red-600">{voucherError}</p>
          )}
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex justify-between text-[#3f5f4b]">
            <span>Total Berat Pengiriman (termasuk kemasan)</span>
            <span>{formatWeight(summary.totalShippingWeightGrams)}</span>
          </div>
          <div className="flex justify-between text-[#3f5f4b]">
            <span>Subtotal Produk</span>
            <span>{formatRupiah(summary.subtotalIdr)}</span>
          </div>
          {packagingFeeIdr > 0 && (
            <div className="flex justify-between text-[#3f5f4b]">
              <span>Kemasan Dingin (Thermal Bag + Ice Gel)</span>
              <span>{formatRupiah(packagingFeeIdr)}</span>
            </div>
          )}
          <div className="flex justify-between text-[#3f5f4b]">
            <span>Ongkos Kirim</span>
            <span>
              {selectedRate ? formatRupiah(shippingCostIdr) : "Pilih kurir"}
            </span>
          </div>
          {discountIdr > 0 && appliedVoucher && (
            <div className="flex justify-between text-emerald-700 font-medium">
              <span>Diskon Voucher ({appliedVoucher.code})</span>
              <span>−{formatRupiah(discountIdr)}</span>
            </div>
          )}
          <div className="flex justify-between pt-3 border-t border-[#dfece1] text-lg font-bold text-[#163d28]">
            <span>Total Bayar</span>
            <span>{formatRupiah(grandTotalIdr)}</span>
          </div>
        </div>

        {submitError && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
            {submitError}
          </div>
        )}

        <Button
          type="submit"
          variant="harvest"
          size="lg"
          disabled={submitting || !selectedRate || loadingRates}
          className="w-full"
        >
          {submitting ? "Membuat Pesanan..." : "Bayar Sekarang"}
        </Button>

        <a
          href={buildWhatsAppUrl(
            buildManualOrderWhatsAppMessage({
              items,
              subtotalIdr: summary.subtotalIdr,
              totalShippingWeightGrams: summary.totalShippingWeightGrams,
              hasColdItems: summary.hasColdItems,
              customerName: customerName || undefined,
              customerPhone: customerPhone || undefined,
              addressSummary: address
                ? `${address}${district ? `, ${district}` : ""}, ${city}, ${province} ${postalCode}`
                : undefined,
              courierLabel: selectedRate?.serviceLabel,
              packagingFeeIdr,
              shippingCostIdr: selectedRate ? shippingCostIdr : undefined,
              totalIdr: selectedRate ? grandTotalIdr : undefined,
              notes: notes || undefined,
            }),
          )}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#25D366]/60 bg-white px-4 py-2.5 text-center text-sm font-semibold text-[#163d28] hover:bg-[#f2f7f3] transition"
        >
          <MessageCircle className="h-4 w-4 shrink-0 text-[#25D366]" />
          Pesan Manual via WhatsApp
        </a>

        <div className="flex items-start gap-2 text-[11px] text-[#4b6b56]">
          <ShieldCheck className="w-4 h-4 text-[#286044] shrink-0 mt-0.5" />
          <span>
            Pesanan menunggu pembayaran berlaku selama 45 menit sebelum dibatalkan otomatis.
          </span>
        </div>
      </aside>
    </form>
  );
}
