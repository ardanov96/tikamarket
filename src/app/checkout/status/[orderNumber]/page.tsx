import Link from "next/link";
import { eq } from "drizzle-orm";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { getDb } from "@/db";
import { orders, orderItems, paymentTransactions } from "@/db/schema";
import { getPaymentProvider } from "@/lib/payment";
import {
  buildWhatsAppUrl,
  OFFICIAL_WHATSAPP_DISPLAY,
} from "@/lib/contact";
import { formatDateId, formatRupiah } from "@/lib/utils";
import { StoreNavbar } from "@/components/layout/store-navbar";
import { StoreFooter } from "@/components/layout/store-footer";
import { DevPaymentSimulator } from "@/components/checkout/dev-payment-simulator";
import { PurchasePixelTracker } from "@/components/checkout/purchase-pixel-tracker";

export const dynamic = "force-dynamic";

export default async function CheckoutStatusPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;

  if (!process.env.DATABASE_URL) {
    return (
      <div className="min-h-screen flex flex-col">
        <StoreNavbar />
        <main className="flex-1 mx-auto max-w-xl px-4 py-16 text-center space-y-4">
          <h1 className="text-xl font-bold">Database Belum Terhubung</h1>
          <p className="text-sm text-[#3f5f4b]">
            Isi `DATABASE_URL` untuk melihat status pesanan {orderNumber}.
          </p>
        </main>
        <StoreFooter />
      </div>
    );
  }

  const db = getDb();
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber))
    .limit(1);

  if (!order) {
    return (
      <div className="min-h-screen flex flex-col">
        <StoreNavbar />
        <main className="flex-1 mx-auto max-w-xl px-4 py-16 text-center space-y-4">
          <h1 className="text-xl font-bold">Pesanan Tidak Ditemukan</h1>
          <Link href="/produk" className="text-sm text-[#c86d2d] underline">
            Kembali ke Katalog
          </Link>
        </main>
        <StoreFooter />
      </div>
    );
  }

  const [items, [tx]] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
    db
      .select()
      .from(paymentTransactions)
      .where(eq(paymentTransactions.orderId, order.id))
      .limit(1),
  ]);

  const isDevMock =
    getPaymentProvider().name === "dev_mock" &&
    process.env.NODE_ENV !== "production" &&
    order.paymentStatus === "pending";

  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />
      <main className="flex-1 mx-auto w-full max-w-2xl px-4 py-10 space-y-6">
        <div className="rounded-2xl border border-[#cfe0d2] bg-white p-6 md:p-8 space-y-5">
          <div className="flex items-center gap-3">
            {order.paymentStatus === "paid" ? (
              <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0" />
            ) : order.paymentStatus === "failed" ? (
              <XCircle className="w-8 h-8 text-red-600 shrink-0" />
            ) : (
              <Clock className="w-8 h-8 text-amber-600 shrink-0" />
            )}
            <div>
              <p className="text-xs font-mono text-[#4b6b56]">
                Order #{order.orderNumber}
              </p>
              <h1 className="text-xl md:text-2xl font-bold text-[#163d28]">
                {order.paymentStatus === "paid"
                  ? "Pembayaran Berhasil Dikonfirmasi"
                  : order.paymentStatus === "failed"
                    ? "Pesanan Dibatalkan / Kedaluwarsa"
                    : "Menunggu Pembayaran"}
              </h1>
            </div>
          </div>

          {order.paymentStatus === "pending" && order.reservedUntil && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Stok segar di-reserve hingga{" "}
              <strong>{new Date(order.reservedUntil).toLocaleTimeString("id-ID")}</strong>.
            </p>
          )}

          {isDevMock && <DevPaymentSimulator orderNumber={order.orderNumber} />}
          {order.paymentStatus === "paid" && (
            <PurchasePixelTracker
              orderNumber={order.orderNumber}
              valueIdr={order.totalIdr}
              shippingIdr={order.shippingCostIdr}
            />
          )}

          <div className="border-t border-[#dfece1] pt-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[#4b6b56]">Penerima</span>
              <span className="font-semibold">{order.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#4b6b56]">Kurir</span>
              <span className="font-semibold uppercase">
                {order.courierCode} · {order.courierService}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#4b6b56]">Tanggal Order</span>
              <span>{formatDateId(order.orderedAt)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#4b6b56]">Gateway</span>
              <span>{tx?.provider ?? "-"}</span>
            </div>
          </div>

          <div className="border-t border-[#dfece1] pt-4 space-y-2">
            {items.map((i) => (
              <div key={i.id} className="flex justify-between text-xs">
                <span>
                  {i.productName} {i.variantName ? `(${i.variantName})` : ""} x
                  {i.quantity}
                </span>
                <span className="font-medium">
                  {formatRupiah(i.unitPriceIdr * i.quantity)}
                </span>
              </div>
            ))}
            <div className="flex justify-between text-sm font-bold pt-2 border-t border-[#dfece1]">
              <span>Total</span>
              <span>{formatRupiah(order.totalIdr)}</span>
            </div>
          </div>

          <p className="rounded-xl bg-[#f4f8f4] border border-[#d2e3d5] px-3.5 py-2.5 text-[11px] text-[#3f5f4b]">
            <strong>Garansi Kesegaran:</strong> Jika produk segar diterima rusak atau tidak dingin, laporkan ke WhatsApp resmi kami ({OFFICIAL_WHATSAPP_DISPLAY}) maksimal 6 jam setelah paket tiba dengan foto/video unboxing.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={`/lacak?orderNumber=${order.orderNumber}`}
              className="rounded-xl bg-[#163d28] px-4 py-2 text-xs font-semibold text-white hover:bg-[#286044]"
            >
              Lacak Status Pesanan
            </Link>
            <Link
              href={`/invoice/${order.orderNumber}?phoneLast4=${order.customerPhone.replace(/\D/g, "").slice(-4)}`}
              target="_blank"
              className="rounded-xl border border-[#bfd4c3] px-4 py-2 text-xs font-semibold text-[#163d28] hover:bg-[#e5f1e7]"
            >
              Cetak Invoice
            </Link>
            <a
              href={buildWhatsAppUrl(
                `Halo Tika Fresh, saya ingin konfirmasi pesanan #${order.orderNumber}.`,
              )}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-[#286044] px-4 py-2 text-xs font-semibold text-[#163d28] hover:bg-[#f2f7f3]"
            >
              WhatsApp Resmi ({OFFICIAL_WHATSAPP_DISPLAY})
            </a>
            <Link
              href="/produk"
              className="rounded-xl border border-[#bfd4c3] px-4 py-2 text-xs font-medium text-[#163d28] hover:bg-[#e2efe4]"
            >
              Belanja Lagi
            </Link>
          </div>
        </div>
      </main>
      <StoreFooter />
    </div>
  );
}
