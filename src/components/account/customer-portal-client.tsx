"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  ExternalLink,
  FileText,
  LogOut,
  MapPin,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  User,
} from "lucide-react";
import type { CustomerAddress } from "@/db/schema";
import { authClient } from "@/lib/auth-client";
import { formatScheduledDateLabel } from "@/lib/delivery-schedule";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/labels";
import { formatDateId, formatRupiah } from "@/lib/utils";
import { useCartStore, type CartItem } from "@/store/cart";
import { Badge, FieldLabel, Input } from "@/components/ui/form-controls";
import { Button } from "@/components/ui/button";

export interface PortalOrderRow {
  id: string;
  orderNumber: string;
  orderedAt: string;
  status: string;
  paymentStatus: string;
  totalIdr: number;
  courierCode: string | null;
  courierService: string | null;
  trackingNumber: string | null;
  scheduledDeliveryDate: string | null;
  city: string;
  province: string;
  items: Array<{
    id: string;
    productName: string;
    variantName: string | null;
    quantity: number;
    unitPriceIdr: number;
    reorderItem: Omit<CartItem, "quantity"> | null;
  }>;
}

export function CustomerPortalClient({
  user,
  orders,
  initialAddresses = [],
}: {
  user: { name: string; email: string; role: string };
  orders: PortalOrderRow[];
  initialAddresses?: CustomerAddress[];
}) {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useCartStore((s) => s.openCart);
  const [notice, setNotice] = useState<string | null>(null);
  const [addresses, setAddresses] = useState<CustomerAddress[]>(initialAddresses);
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState("Rumah");
  const [addrName, setAddrName] = useState(user.name);
  const [addrPhone, setAddrPhone] = useState("");
  const [addrLine, setAddrLine] = useState("");
  const [addrCity, setAddrCity] = useState("Denpasar");
  const [addrProvince, setAddrProvince] = useState("Bali");
  const [addrPostal, setAddrPostal] = useState("80234");
  const [addrSaving, setAddrSaving] = useState(false);

  async function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault();
    setAddrSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/account/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: addrLabel,
          recipientName: addrName,
          recipientPhone: addrPhone,
          address: addrLine,
          city: addrCity,
          province: addrProvince,
          postalCode: addrPostal,
        }),
      });
      const data = (await res.json()) as {
        addresses?: CustomerAddress[];
        error?: string;
      };
      if (!res.ok) {
        setNotice(data.error ?? "Gagal menyimpan alamat.");
        return;
      }
      if (data.addresses) setAddresses(data.addresses);
      setShowAddrForm(false);
      setAddrLine("");
      router.refresh();
    } finally {
      setAddrSaving(false);
    }
  }

  async function handleDeleteAddress(id: string) {
    const res = await fetch(`/api/account/addresses?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    }
  }

  async function handleLogout() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  function handleReorder(order: PortalOrderRow) {
    let added = 0;
    let skipped = 0;

    for (const item of order.items) {
      if (item.reorderItem && item.reorderItem.stock > 0) {
        addItem(item.reorderItem, item.quantity);
        added += 1;
      } else {
        skipped += 1;
      }
    }

    if (added === 0) {
      setNotice(
        `Maaf, seluruh item pada pesanan #${order.orderNumber} sedang habis atau tidak aktif.`,
      );
      return;
    }

    if (skipped > 0) {
      setNotice(
        `${added} produk ditambahkan ke keranjang (${skipped} produk dilewati karena stok habis).`,
      );
    } else {
      setNotice(null);
    }
    openCart();
  }

  const isAdmin = user.role === "admin" || user.role === "staff";

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#cfe0d2] bg-white p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#e5f1e7] text-[#163d28]">
            <User className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-[#163d28]">{user.name}</h1>
              {isAdmin && <Badge tone="info">Staf / Admin</Badge>}
            </div>
            <p className="text-xs text-[#4b6b56]">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#163d28] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#286044] transition"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Dashboard Admin
            </Link>
          )}
          <Button type="button" variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </Button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          {notice}
        </div>
      )}

      {/* Buku Alamat Tersimpan */}
      <div className="rounded-2xl border border-[#cfe0d2] bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#163d28] flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#286044]" />
            Alamat Pengiriman Tersimpan ({addresses.length})
          </h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowAddrForm((v) => !v)}
          >
            <Plus className="w-3.5 h-3.5" />
            {showAddrForm ? "Tutup" : "Tambah Alamat"}
          </Button>
        </div>

        {showAddrForm && (
          <form
            onSubmit={handleSaveAddress}
            className="grid sm:grid-cols-2 gap-3 rounded-xl border border-[#dfece1] bg-[#f4f8f4] p-4"
          >
            <div>
              <FieldLabel>Label Alamat *</FieldLabel>
              <Input
                required
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                placeholder="Rumah / Kantor"
              />
            </div>
            <div>
              <FieldLabel>Nama Penerima *</FieldLabel>
              <Input
                required
                value={addrName}
                onChange={(e) => setAddrName(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>No. WhatsApp / HP *</FieldLabel>
              <Input
                required
                value={addrPhone}
                onChange={(e) => setAddrPhone(e.target.value)}
                placeholder="0812..."
              />
            </div>
            <div>
              <FieldLabel>Alamat Lengkap *</FieldLabel>
              <Input
                required
                value={addrLine}
                onChange={(e) => setAddrLine(e.target.value)}
                placeholder="Jl. Raya Puputan No. 12"
              />
            </div>
            <div>
              <FieldLabel>Kota / Kabupaten *</FieldLabel>
              <Input
                required
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <FieldLabel>Provinsi *</FieldLabel>
                <Input
                  required
                  value={addrProvince}
                  onChange={(e) => setAddrProvince(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Kode Pos *</FieldLabel>
                <Input
                  required
                  value={addrPostal}
                  onChange={(e) => setAddrPostal(e.target.value)}
                />
              </div>
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" size="sm" disabled={addrSaving}>
                {addrSaving ? "Menyimpan..." : "Simpan Alamat"}
              </Button>
            </div>
          </form>
        )}

        {addresses.length === 0 ? (
          <p className="text-xs text-[#4b6b56]">
            Belum ada alamat tersimpan. Simpan alamat agar checkout berikutnya cukup 1 klik.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="rounded-xl border border-[#dfece1] bg-[#f4f8f4] p-3.5 text-xs flex items-start justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <strong className="text-[#163d28]">{addr.label}</strong>
                  <p className="font-medium text-[#2f4b39]">
                    {addr.recipientName} ({addr.recipientPhone})
                  </p>
                  <p className="text-[#4b6b56]">
                    {addr.address}, {addr.city}, {addr.province} {addr.postalCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAddress(addr.id)}
                  className="text-[#8a998e] hover:text-red-600 p-1 cursor-pointer"
                  title="Hapus alamat"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#163d28]">
            Riwayat Pesanan ({orders.length})
          </h2>
          <Link
            href="/produk"
            className="text-xs font-semibold text-[#c86d2d] hover:underline"
          >
            Belanja Lagi &rarr;
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#bfd4c3] bg-white p-10 text-center space-y-3">
            <ShoppingBag className="w-8 h-8 mx-auto text-[#286044]" />
            <p className="text-sm font-semibold text-[#163d28]">
              Belum ada riwayat pesanan di akun ini
            </p>
            <p className="text-xs text-[#4b6b56]">
              Pesanan yang Anda buat saat masuk akun akan muncul otomatis di sini untuk beli ulang 1-klik.
            </p>
            <Link
              href="/produk"
              className="inline-flex items-center justify-center rounded-xl bg-[#c86d2d] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
            >
              Jelajahi Katalog Panen
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-[#cfe0d2] bg-white p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e6efe7] pb-3">
                  <div>
                    <p className="font-mono text-xs font-bold text-[#163d28]">
                      #{order.orderNumber}
                    </p>
                    <p className="text-xs text-[#4b6b56] mt-0.5">
                      {formatDateId(order.orderedAt)} · {order.city},{" "}
                      {order.province}
                    </p>
                    {order.scheduledDeliveryDate && (
                      <p className="text-[11px] text-[#286044] mt-1 flex items-center gap-1">
                        <CalendarDays className="w-3.5 h-3.5" />
                        Jadwal kirim:{" "}
                        <strong>
                          {formatScheduledDateLabel(order.scheduledDeliveryDate) ??
                            order.scheduledDeliveryDate}
                        </strong>
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      tone={
                        order.paymentStatus === "paid"
                          ? "success"
                          : order.paymentStatus === "failed"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {PAYMENT_STATUS_LABELS[order.paymentStatus] ??
                        order.paymentStatus}
                    </Badge>
                    <Badge tone="info">
                      {ORDER_STATUS_LABELS[order.status] ?? order.status}
                    </Badge>
                  </div>
                </div>

                <ul className="space-y-1 text-xs text-[#2f4b39]">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-2">
                      <span>
                        {item.productName}{" "}
                        {item.variantName ? `(${item.variantName})` : ""} x
                        {item.quantity}
                      </span>
                      <span className="font-medium text-[#163d28]">
                        {formatRupiah(item.unitPriceIdr * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e6efe7] pt-3">
                  <div className="text-xs">
                    <span className="text-[#4b6b56]">Total: </span>
                    <strong className="text-sm text-[#163d28]">
                      {formatRupiah(order.totalIdr)}
                    </strong>
                    {order.trackingNumber && (
                      <span className="ml-3 font-mono text-[11px] text-[#3f5f4b]">
                        Resi: {order.trackingNumber}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/invoice/${order.orderNumber}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#bfd4c3] px-3 py-1.5 text-xs font-medium text-[#163d28] hover:bg-[#e5f1e7] transition"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Invoice
                    </Link>
                    <Link
                      href={`/lacak?orderNumber=${order.orderNumber}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#bfd4c3] px-3 py-1.5 text-xs font-medium text-[#163d28] hover:bg-[#e5f1e7] transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Lacak &amp; Klaim / Ulas
                    </Link>
                    <Button
                      type="button"
                      variant="harvest"
                      size="sm"
                      onClick={() => handleReorder(order)}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Beli Lagi
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
