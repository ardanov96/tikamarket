import Link from "next/link";
import { eq, inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Snowflake } from "lucide-react";
import { getDb } from "@/db";
import { orders, orderItems, products } from "@/db/schema";
import { requireAdminSession } from "@/lib/admin-auth";
import { OFFICIAL_WHATSAPP_DISPLAY } from "@/lib/contact";
import { formatScheduledDateLabel } from "@/lib/delivery-schedule";
import { formatWeight } from "@/lib/utils";
import { PrintActionButton } from "@/components/orders/print-action-button";

export const dynamic = "force-dynamic";

export default async function ThermalShippingLabelPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminSession();

  const { id } = await params;
  const db = getDb();
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, id))
    .limit(1);

  if (!order) {
    notFound();
  }

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  const prodIds = items
    .map((i) => i.productId)
    .filter((pid): pid is string => Boolean(pid));
  const prodRows =
    prodIds.length > 0
      ? await db.select().from(products).where(inArray(products.id, prodIds))
      : [];

  const hasFrozen = prodRows.some((p) => p.storageType === "frozen");
  const hasChiller =
    prodRows.some((p) => p.storageType === "chiller") ||
    order.packagingFeeIdr > 0;
  const handlingBadge = hasFrozen
    ? "FROZEN · SIMPAN BEKU (-18°C)"
    : hasChiller
      ? "FRESH CHILLER · JAGA DINGIN"
      : "HASIL KEBUN SEGAR · HINDARI PANAS";

  const totalNetWeight = items.reduce(
    (sum, i) => sum + i.weightGrams * i.quantity,
    0,
  );
  const metadata = (order.metadata ?? {}) as {
    batchAllocations?: Array<{ batchCode: string; quantity: number }>;
  };

  return (
    <div className="space-y-4">
      <style>{`
        @media print {
          @page { size: 100mm 150mm; margin: 4mm; }
          body { background: #ffffff !important; }
        }
      `}</style>

      <div className="flex items-center justify-between gap-3 print:hidden">
        <Link
          href={`/admin/orders/${order.id}`}
          className="text-xs font-medium text-[#3f5f4b] hover:text-[#163d28]"
        >
          &larr; Kembali ke Detail Order
        </Link>
        <PrintActionButton label="Cetak Label 100×150mm" />
      </div>

      {/* Stiker Thermal 100x150mm */}
      <div className="mx-auto w-full max-w-[380px] rounded-xl border-2 border-black bg-white p-4 text-black space-y-3 print:max-w-none print:rounded-none print:border">
        <div className="flex items-center justify-between border-b-2 border-black pb-2">
          <div>
            <p className="text-sm font-extrabold uppercase tracking-tight">
              TIKA FARMS PUPUAN
            </p>
            <p className="text-[10px]">Tabanan, Bali · WA {OFFICIAL_WHATSAPP_DISPLAY}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase">
              {(order.courierCode ?? "KURIR").toUpperCase()}
            </p>
            <p className="text-[10px]">{order.courierService ?? "-"}</p>
          </div>
        </div>

        {/* Handling Banner */}
        <div className="flex items-center justify-center gap-1.5 bg-black px-2 py-1.5 text-center text-[11px] font-extrabold tracking-wide text-white">
          {(hasFrozen || hasChiller) && <Snowflake className="w-3.5 h-3.5 shrink-0" />}
          <span>{handlingBadge}</span>
        </div>

        {/* Order & Resi */}
        <div className="grid grid-cols-2 gap-2 border-b border-black pb-2 text-[11px]">
          <div>
            <span className="block text-[9px] uppercase">No. Order</span>
            <strong className="font-mono">{order.orderNumber}</strong>
          </div>
          <div className="text-right">
            <span className="block text-[9px] uppercase">No. Resi / AWB</span>
            <strong className="font-mono">
              {order.trackingNumber ?? "BELUM TERBIT"}
            </strong>
          </div>
          {order.scheduledDeliveryDate && (
            <div className="col-span-2 text-[10px]">
              Jadwal Kirim:{" "}
              <strong>
                {formatScheduledDateLabel(order.scheduledDeliveryDate) ??
                  order.scheduledDeliveryDate}
              </strong>
            </div>
          )}
        </div>

        {/* Penerima */}
        <div className="border-b border-black pb-2 text-xs space-y-0.5">
          <p className="text-[9px] font-bold uppercase">Penerima:</p>
          <p className="font-extrabold text-sm">
            {order.customerName} ({order.customerPhone})
          </p>
          <p className="text-[11px] leading-snug">
            {order.shippingAddress.address}
            {order.shippingAddress.district
              ? `, Kec. ${order.shippingAddress.district}`
              : ""}
            , {order.shippingAddress.city}, {order.shippingAddress.province}{" "}
            {order.shippingAddress.postalCode}
          </p>
          {order.notes && (
            <p className="text-[10px] italic pt-0.5">Catatan: {order.notes}</p>
          )}
        </div>

        {/* Isi Paket */}
        <div className="space-y-1 text-[10px]">
          <div className="flex justify-between font-bold uppercase">
            <span>Isi Paket ({items.length} item)</span>
            <span>Berat Net: {formatWeight(totalNetWeight)}</span>
          </div>
          <ul className="space-y-0.5">
            {items.map((item) => (
              <li key={item.id} className="flex justify-between gap-2">
                <span>
                  {item.quantity}x {item.productName}
                  {item.variantName ? ` (${item.variantName})` : ""}
                </span>
                <span className="font-mono">{item.sku}</span>
              </li>
            ))}
          </ul>
          {metadata.batchAllocations && metadata.batchAllocations.length > 0 && (
            <p className="pt-1 text-[9px] font-mono">
              Batch FEFO:{" "}
              {metadata.batchAllocations
                .map((b) => `${b.batchCode}(${b.quantity})`)
                .join(", ")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
