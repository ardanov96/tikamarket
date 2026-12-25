"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { FileText, Printer, Snowflake, Tag, Truck } from "lucide-react";
import { formatScheduledDateLabel } from "@/lib/delivery-schedule";
import type { Order, OrderItem, orderStatusHistory } from "@/db/schema";
import {
  bookBiteshipPickupAction,
  updateOrderStatusAction,
} from "@/app/admin/orders/actions";
import { Button } from "@/components/ui/button";
import {
  Badge,
  FieldLabel,
  Input,
  SelectInput,
} from "@/components/ui/form-controls";
import {
  CHANNEL_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/labels";
import { formatDateId, formatRupiah, formatWeight } from "@/lib/utils";

type StatusHistoryRow = typeof orderStatusHistory.$inferSelect;

export function OrderDetailClient({
  order,
  items,
  history,
}: {
  order: Order;
  items: OrderItem[];
  history: StatusHistoryRow[];
}) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);

  const [status, setStatus] = useState<Order["status"]>(order.status);
  const [courierCode, setCourierCode] = useState(order.courierCode ?? "");
  const [trackingNumber, setTrackingNumber] = useState(order.trackingNumber ?? "");
  const [reason, setReason] = useState("");

  const metadata = (order.metadata ?? {}) as {
    batchAllocations?: Array<{
      productId: string;
      batchId: string;
      batchCode: string;
      quantity: number;
    }>;
    latePaymentConflict?: boolean;
    latePaymentError?: string;
  };
  const batchAllocations = metadata.batchAllocations ?? [];

  function handleUpdateStatus(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      try {
        await updateOrderStatusAction({
          orderId: order.id,
          status,
          courierCode,
          trackingNumber,
          reason,
        });
        setFeedback("Status pesanan & resi berhasil diperbarui.");
      } catch (err) {
        setFeedback(err instanceof Error ? err.message : "Gagal update status.");
      }
    });
  }

  function handleBookPickup() {
    setFeedback(null);
    startTransition(async () => {
      try {
        const res = await bookBiteshipPickupAction(order.id);
        setTrackingNumber(res.trackingNumber);
        setStatus("packed");
        setFeedback(`Booking pickup berhasil! Resi: ${res.trackingNumber}`);
      } catch (err) {
        setFeedback(err instanceof Error ? err.message : "Booking pickup gagal.");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold font-mono">{order.orderNumber}</h1>
            <Badge tone="info">
              {CHANNEL_LABELS[order.channelType] ?? order.channelType}
            </Badge>
            <Badge
              tone={
                order.paymentStatus === "paid"
                  ? "success"
                  : order.paymentStatus === "failed"
                    ? "danger"
                    : "warning"
              }
            >
              {PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}
            </Badge>
            <Badge>{ORDER_STATUS_LABELS[order.status] ?? order.status}</Badge>
          </div>
          <p className="text-xs text-[#3f5f4b] mt-1">
            Dipesan {formatDateId(order.orderedAt)} · Segmen:{" "}
            {order.shippingSegment}
            {order.scheduledDeliveryDate && (
              <>
                {" "}
                · Jadwal Kirim:{" "}
                <strong className="text-[#163d28]">
                  {formatScheduledDateLabel(order.scheduledDeliveryDate) ??
                    order.scheduledDeliveryDate}
                </strong>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {!order.trackingNumber &&
            order.paymentStatus === "paid" &&
            order.status !== "cancelled" &&
            order.status !== "delivered" && (
              <Button
                type="button"
                variant="harvest"
                disabled={isPending}
                onClick={handleBookPickup}
              >
                <Truck className="w-4 h-4" />
                Booking Pickup Biteship / Paxel
              </Button>
            )}
          <Link
            href={`/admin/orders/${order.id}/label`}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#bfd4c3] bg-white px-3 py-2 text-xs font-medium text-[#163d28] hover:bg-[#e6f0e8]"
          >
            <Tag className="w-3.5 h-3.5" />
            Label Thermal 100×150
          </Link>
          <Link
            href={`/invoice/${order.orderNumber}`}
            target="_blank"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#bfd4c3] bg-white px-3 py-2 text-xs font-medium text-[#163d28] hover:bg-[#e6f0e8]"
          >
            <FileText className="w-3.5 h-3.5" />
            Invoice
          </Link>
          <Button
            type="button"
            variant="outline"
            onClick={() => window.print()}
          >
            <Printer className="w-4 h-4" />
            Packing Slip
          </Button>
        </div>
      </div>

      {metadata.latePaymentConflict && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-800">
          <strong>Konflik Pembayaran Telat:</strong> Pembayaran diterima setelah order kedaluwarsa dan stok sudah habis ({metadata.latePaymentError ?? "stok tidak cukup"}). Segera hubungi pembeli via WhatsApp untuk refund atau penjadwalan panen berikutnya.
        </div>
      )}

      {feedback && (
        <div className="rounded-lg border border-[#bfd4c3] bg-[#e2efe4] px-4 py-2.5 text-xs font-medium print:hidden">
          {feedback}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-5">
          {/* Packing Slip & Item Perishable */}
          <section className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-base">
                Packing Slip &amp; Item Segar (FEFO)
              </h2>
              {order.packagingFeeIdr > 0 && (
                <Badge tone="info">
                  <Snowflake className="w-3 h-3 mr-1" /> Wajib Thermal Bag + Ice Gel
                </Badge>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#cfe0d2] text-left text-[#4b6b56]">
                    <th className="py-2 pr-3">Produk</th>
                    <th className="py-2 pr-3">SKU</th>
                    <th className="py-2 pr-3">Qty</th>
                    <th className="py-2 pr-3">Berat</th>
                    <th className="py-2 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const itemAllocs = item.productId
                      ? batchAllocations.filter(
                          (a) => a.productId === item.productId,
                        )
                      : [];
                    return (
                      <tr key={item.id} className="border-b border-[#e6efe7]">
                        <td className="py-2.5 pr-3">
                          <strong className="block text-[#163d28]">
                            {item.productName}
                          </strong>
                          {item.variantName && (
                            <span className="text-[#4b6b56] block">
                              {item.variantName}
                            </span>
                          )}
                          {itemAllocs.length > 0 && (
                            <span className="text-[11px] font-mono text-[#286044] block mt-0.5">
                              Batch:{" "}
                              {itemAllocs
                                .map((a) => `${a.batchCode} (${a.quantity})`)
                                .join(", ")}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 font-mono">{item.sku}</td>
                        <td className="py-2.5 pr-3 font-semibold">{item.quantity}</td>
                        <td className="py-2.5 pr-3">
                          {formatWeight(item.weightGrams * item.quantity)}
                        </td>
                        <td className="py-2.5 text-right font-medium">
                          {formatRupiah(item.unitPriceIdr * item.quantity)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="border-t border-[#cfe0d2] pt-3 space-y-1 text-xs">
              <div className="flex justify-between text-[#4b6b56]">
                <span>Subtotal</span>
                <span>{formatRupiah(order.subtotalIdr)}</span>
              </div>
              {order.packagingFeeIdr > 0 && (
                <div className="flex justify-between text-[#4b6b56]">
                  <span>Kemasan Dingin</span>
                  <span>{formatRupiah(order.packagingFeeIdr)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#4b6b56]">
                <span>Ongkos Kirim</span>
                <span>{formatRupiah(order.shippingCostIdr)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-1">
                <span>Total</span>
                <span>{formatRupiah(order.totalIdr)}</span>
              </div>
            </div>
          </section>

          {/* Alamat Pengiriman */}
          <section className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-2 text-xs">
            <h2 className="font-semibold text-base">Penerima &amp; Alamat</h2>
            <p>
              <strong>{order.shippingAddress.name}</strong> ·{" "}
              {order.shippingAddress.phone}
            </p>
            <p className="text-[#344d3c]">{order.shippingAddress.address}</p>
            <p className="text-[#3f5f4b]">
              {order.shippingAddress.district ? `${order.shippingAddress.district}, ` : ""}
              {order.shippingAddress.city}, {order.shippingAddress.province}{" "}
              {order.shippingAddress.postalCode}
            </p>
            {order.shippingAddress.lat !== undefined &&
              order.shippingAddress.lng !== undefined && (
                <p className="text-[#4b6b56]">
                  Koordinat Bali: {order.shippingAddress.lat},{" "}
                  {order.shippingAddress.lng}{" "}
                  <a
                    href={`https://maps.google.com/?q=${order.shippingAddress.lat},${order.shippingAddress.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#c86d2d] underline"
                  >
                    Buka Google Maps
                  </a>
                </p>
              )}
            {order.notes && (
              <p className="rounded-lg bg-[#f4f8f4] p-2.5 text-[#163d28]">
                Catatan: {order.notes}
              </p>
            )}
          </section>
        </div>

        <div className="lg:col-span-5 space-y-5 print:hidden">
          <form
            onSubmit={handleUpdateStatus}
            className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4"
          >
            <h2 className="font-semibold text-base">Update Status &amp; Resi</h2>
            <div>
              <FieldLabel>Status Pesanan</FieldLabel>
              <SelectInput
                value={status}
                onChange={(e) => setStatus(e.target.value as Order["status"])}
              >
                <option value="new">New</option>
                <option value="confirmed">Confirmed</option>
                <option value="packed">Packed (Siap Kirim)</option>
                <option value="shipped">Shipped (Dikirim)</option>
                <option value="delivered">Delivered (Tiba)</option>
                <option value="cancelled">Cancelled (Batalkan &amp; Kembalikan Stok)</option>
                <option value="returned">Returned</option>
              </SelectInput>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Kurir</FieldLabel>
                <Input
                  value={courierCode}
                  onChange={(e) => setCourierCode(e.target.value)}
                  placeholder="paxel / gojek"
                />
              </div>
              <div>
                <FieldLabel>Nomor Resi (AWB)</FieldLabel>
                <Input
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="EM.12345678"
                />
              </div>
            </div>
            <div>
              <FieldLabel>Catatan Perubahan</FieldLabel>
              <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Paket sudah dijemput Hero Paxel"
              />
            </div>
            <Button type="submit" disabled={isPending} className="w-full">
              Simpan Status Order
            </Button>
          </form>

          <section className="rounded-xl border border-[#c9dccd] bg-white p-5 space-y-3">
            <h2 className="font-semibold text-base">Riwayat Status</h2>
            <ul className="space-y-2 text-xs">
              {history.map((h) => (
                <li key={h.id} className="border-l-2 border-[#286044] pl-3">
                  <strong className="uppercase">{h.toStatus}</strong> ·{" "}
                  <span className="text-[#4b6b56]">{formatDateId(h.createdAt)}</span>
                  {h.reason && <p className="text-[#3f5f4b]">{h.reason}</p>}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
