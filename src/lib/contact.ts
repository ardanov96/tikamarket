import { formatRupiah, formatWeight } from "@/lib/utils";

export const OFFICIAL_WHATSAPP_NUMBER = (
  process.env.NEXT_PUBLIC_OFFICIAL_WHATSAPP || "6285645454897"
).replace(/\D/g, "");

export const OFFICIAL_WHATSAPP_DISPLAY = "+62 856-4545-4897";

export function buildWhatsAppUrl(message?: string): string {
  const base = `https://wa.me/${OFFICIAL_WHATSAPP_NUMBER}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export interface ManualWhatsAppOrderItem {
  name: string;
  variantName?: string | null;
  quantity: number;
  priceIdr: number;
  weightGrams: number;
}

export function buildManualOrderWhatsAppMessage(input: {
  items: ManualWhatsAppOrderItem[];
  subtotalIdr: number;
  totalShippingWeightGrams: number;
  hasColdItems: boolean;
  customerName?: string;
  customerPhone?: string;
  addressSummary?: string;
  courierLabel?: string;
  shippingCostIdr?: number;
  packagingFeeIdr?: number;
  totalIdr?: number;
  notes?: string;
}): string {
  const lines: string[] = [
    "Halo Tika Farms, saya ingin memesan produk berikut secara manual:",
    "",
    ...input.items.map((item) => {
      const label = item.variantName
        ? `${item.name} (${item.variantName})`
        : item.name;
      return `- ${label} x${item.quantity} = ${formatRupiah(item.priceIdr * item.quantity)}`;
    }),
    "",
    `Total Berat Kirim: ${formatWeight(input.totalShippingWeightGrams)}${
      input.hasColdItems ? " (perlu kemasan dingin)" : ""
    }`,
    `Subtotal Produk: ${formatRupiah(input.subtotalIdr)}`,
  ];

  if (input.courierLabel) {
    lines.push(`Kurir Pilihan: ${input.courierLabel}`);
  }
  if (input.packagingFeeIdr && input.packagingFeeIdr > 0) {
    lines.push(`Kemasan Dingin: ${formatRupiah(input.packagingFeeIdr)}`);
  }
  if (input.shippingCostIdr !== undefined && input.shippingCostIdr > 0) {
    lines.push(`Estimasi Ongkir: ${formatRupiah(input.shippingCostIdr)}`);
  }
  if (input.totalIdr !== undefined && input.totalIdr > 0) {
    lines.push(`Estimasi Total: ${formatRupiah(input.totalIdr)}`);
  }

  if (input.customerName || input.customerPhone || input.addressSummary) {
    lines.push("", "Data Penerima:");
    if (input.customerName) lines.push(`Nama: ${input.customerName}`);
    if (input.customerPhone) lines.push(`No. HP: ${input.customerPhone}`);
    if (input.addressSummary) lines.push(`Alamat: ${input.addressSummary}`);
  }

  if (input.notes) {
    lines.push(`Catatan: ${input.notes}`);
  }

  lines.push("", "Mohon konfirmasi ketersediaan stok dan total pembayarannya. Terima kasih.");
  return lines.join("\n");
}
