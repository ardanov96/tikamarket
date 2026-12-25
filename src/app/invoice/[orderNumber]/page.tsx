import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { orders, orderItems } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { OFFICIAL_WHATSAPP_DISPLAY } from "@/lib/contact";
import { formatScheduledDateLabel } from "@/lib/delivery-schedule";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/labels";
import { formatDateId, formatRupiah, formatWeight } from "@/lib/utils";
import { BrandLogo } from "@/components/layout/brand-logo";
import { PrintActionButton } from "@/components/orders/print-action-button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Invoice Pesanan",
  robots: { index: false, follow: false },
};

export default async function CustomerInvoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ phoneLast4?: string }>;
}) {
  if (!process.env.DATABASE_URL) {
    notFound();
  }

  const { orderNumber } = await params;
  const { phoneLast4 } = await searchParams;
  const db = getDb();

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber.toUpperCase()))
    .limit(1);

  if (!order) {
    notFound();
  }

  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const isStaff = role === "admin" || role === "staff";
  const isOwner =
    Boolean(session) &&
    (order.userId === session?.user.id ||
      (order.customerEmail && order.customerEmail === session?.user.email));
  const cleanPhone4 = phoneLast4?.replace(/\D/g, "").slice(-4);
  const phoneMatches =
    Boolean(cleanPhone4) &&
    cleanPhone4?.length === 4 &&
    order.customerPhone.replace(/\D/g, "").slice(-4) === cleanPhone4;

  if (!isStaff && !isOwner && !phoneMatches) {
    return (
      <main className="min-h-screen bg-[#f4f8f4] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#cfe0d2] bg-white p-6 text-center space-y-3">
          <h1 className="text-lg font-bold text-[#163d28]">
            Verifikasi Akses Invoice
          </h1>
          <p className="text-xs text-[#3f5f4b]">
            Untuk membuka invoice pesanan <strong>#{order.orderNumber}</strong>, silakan buka dari halaman Lacak Pesanan atau masuk ke akun Anda.
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <Link
              href={`/lacak?orderNumber=${order.orderNumber}`}
              className="rounded-lg bg-[#163d28] px-4 py-2 text-xs font-semibold text-white"
            >
              Lacak Pesanan
            </Link>
            <Link
              href={`/login?callbackUrl=/invoice/${order.orderNumber}`}
              className="rounded-lg border border-[#bfd4c3] px-4 py-2 text-xs font-medium text-[#163d28]"
            >
              Masuk Akun
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  const totalWeightGrams = items.reduce(
    (sum, i) => sum + i.weightGrams * i.quantity,
    0,
  );

  return (
    <main className="min-h-screen bg-[#f4f8f4] py-8 px-4 print:bg-white print:p-0">
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex items-center justify-between gap-3 print:hidden">
          <Link
            href={
              isStaff
                ? `/admin/orders/${order.id}`
                : isOwner
                  ? "/akun"
                  : `/lacak?orderNumber=${order.orderNumber}`
            }
            className="text-xs font-medium text-[#3f5f4b] hover:text-[#163d28]"
          >
            &larr; Kembali
          </Link>
          <PrintActionButton label="Cetak / Simpan PDF" />
        </div>

        <article className="rounded-2xl border border-[#cfe0d2] bg-white p-6 sm:p-10 space-y-6 print:border-0 print:rounded-none print:p-4">
          {/* Header Invoice */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#dfece1] pb-6">
            <div className="flex items-center gap-3">
              <BrandLogo className="h-10 w-10" />
              <div>
                <h1 className="text-lg font-bold text-[#163d28]">Tika Fresh</h1>
                <p className="text-xs text-[#4b6b56]">
                  Hasil Perkebunan Pupuan, Kab. Tabanan, Bali
                </p>
                <p className="text-[11px] text-[#4b6b56]">
                  WhatsApp Resmi: {OFFICIAL_WHATSAPP_DISPLAY}
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4b6b56]">
                Invoice Resmi
              </p>
              <p className="text-lg font-mono font-bold text-[#163d28]">
                #{order.orderNumber}
              </p>
              <span
                className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                  order.paymentStatus === "paid"
                    ? "bg-emerald-100 text-emerald-800"
                    : order.paymentStatus === "refunded"
                      ? "bg-sky-100 text-sky-800"
                      : "bg-amber-100 text-amber-800"
                }`}
              >
                {PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}
              </span>
            </div>
          </div>

          {/* Info Pembeli & Pengiriman */}
          <div className="grid sm:grid-cols-2 gap-6 text-xs">
            <div className="space-y-1">
              <p className="font-semibold uppercase tracking-wider text-[11px] text-[#4b6b56]">
                Ditagihkan &amp; Dikirim Kepada
              </p>
              <p className="font-bold text-sm text-[#163d28]">
                {order.customerName}
              </p>
              <p className="text-[#3f5f4b]">{order.customerPhone}</p>
              {order.customerEmail && (
                <p className="text-[#3f5f4b]">{order.customerEmail}</p>
              )}
              <p className="text-[#2f4b39] pt-1 leading-relaxed">
                {order.shippingAddress.address}
                {order.shippingAddress.district
                  ? `, Kec. ${order.shippingAddress.district}`
                  : ""}
                <br />
                {order.shippingAddress.city}, {order.shippingAddress.province}{" "}
                {order.shippingAddress.postalCode}
              </p>
            </div>

            <div className="space-y-1.5 sm:text-right">
              <p className="font-semibold uppercase tracking-wider text-[11px] text-[#4b6b56]">
                Detail Transaksi
              </p>
              <p>
                Tanggal Order:{" "}
                <strong className="text-[#163d28]">
                  {formatDateId(order.orderedAt)}
                </strong>
              </p>
              {order.scheduledDeliveryDate && (
                <p>
                  Jadwal Kirim:{" "}
                  <strong className="text-[#163d28]">
                    {formatScheduledDateLabel(order.scheduledDeliveryDate) ??
                      order.scheduledDeliveryDate}
                  </strong>
                </p>
              )}
              <p>
                Status Order:{" "}
                <strong>{ORDER_STATUS_LABELS[order.status] ?? order.status}</strong>
              </p>
              <p>
                Kurir:{" "}
                <strong className="uppercase">
                  {order.courierCode ?? "-"} ({order.courierService ?? "-"})
                </strong>
              </p>
              {order.trackingNumber && (
                <p>
                  Resi: <strong className="font-mono">{order.trackingNumber}</strong>
                </p>
              )}
            </div>
          </div>

          {/* Tabel Item */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-y border-[#cfe0d2] bg-[#f4f8f4] text-left text-[#4b6b56]">
                  <th className="py-2.5 px-3 font-semibold">Produk</th>
                  <th className="py-2.5 px-3 font-semibold">SKU</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Qty</th>
                  <th className="py-2.5 px-3 font-semibold text-right">
                    Harga Satuan
                  </th>
                  <th className="py-2.5 px-3 font-semibold text-right">
                    Subtotal
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-[#e6efe7]">
                    <td className="py-2.5 px-3 font-medium text-[#163d28]">
                      {item.productName}
                      {item.variantName ? ` (${item.variantName})` : ""}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[#4b6b56]">
                      {item.sku}
                    </td>
                    <td className="py-2.5 px-3 text-right">{item.quantity}</td>
                    <td className="py-2.5 px-3 text-right">
                      {formatRupiah(item.unitPriceIdr)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#163d28]">
                      {formatRupiah(item.unitPriceIdr * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Total */}
          <div className="flex justify-end">
            <div className="w-full sm:w-80 space-y-1.5 text-xs">
              <div className="flex justify-between text-[#4b6b56]">
                <span>Berat Produk ({formatWeight(totalWeightGrams)})</span>
                <span>{formatRupiah(order.subtotalIdr)}</span>
              </div>
              {order.packagingFeeIdr > 0 && (
                <div className="flex justify-between text-[#4b6b56]">
                  <span>Kemasan Dingin (Thermal &amp; Ice Gel)</span>
                  <span>{formatRupiah(order.packagingFeeIdr)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#4b6b56]">
                <span>Ongkos Kirim</span>
                <span>{formatRupiah(order.shippingCostIdr)}</span>
              </div>
              {order.discountIdr > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>
                    Diskon Voucher
                    {order.voucherCode ? ` (${order.voucherCode})` : ""}
                  </span>
                  <span>−{formatRupiah(order.discountIdr)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#cfe0d2] pt-2.5 text-base font-bold text-[#163d28]">
                <span>Total Tagihan</span>
                <span>{formatRupiah(order.totalIdr)}</span>
              </div>
            </div>
          </div>

          <p className="border-t border-[#e6efe7] pt-4 text-[11px] text-[#4b6b56] leading-relaxed">
            Invoice ini sah dan diterbitkan otomatis oleh sistem Tika Fresh Pupuan, Bali. Garansi kesegaran berlaku 6 jam sejak paket diterima dengan melampirkan foto/video unboxing melalui halaman Lacak Pesanan.
          </p>
        </article>
      </div>
    </main>
  );
}
