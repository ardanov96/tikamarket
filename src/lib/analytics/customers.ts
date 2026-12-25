import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { orders, type Order } from "@/db/schema";

export interface CustomerSummaryRow {
  key: string;
  name: string;
  phone: string;
  email: string | null;
  city: string;
  province: string;
  totalOrders: number;
  paidOrders: number;
  totalSpentIdr: number;
  lastOrderAt: Date;
  channels: string[];
}

export function normalizeIndonesianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("62")) return digits;
  return `62${digits}`;
}

export function aggregateCustomerRows(
  orderRows: Array<
    Pick<
      Order,
      | "customerName"
      | "customerPhone"
      | "customerEmail"
      | "shippingAddress"
      | "paymentStatus"
      | "totalIdr"
      | "orderedAt"
      | "channelType"
    >
  >,
): CustomerSummaryRow[] {
  const map = new Map<string, CustomerSummaryRow>();

  for (const o of orderRows) {
    const normPhone = normalizeIndonesianPhone(o.customerPhone);
    const key =
      normPhone ||
      (o.customerEmail ? o.customerEmail.toLowerCase() : o.customerName.toLowerCase());

    const existing = map.get(key);
    const isPaid = o.paymentStatus === "paid";
    const orderDate = new Date(o.orderedAt);

    if (!existing) {
      map.set(key, {
        key,
        name: o.customerName,
        phone: o.customerPhone,
        email: o.customerEmail ?? null,
        city: o.shippingAddress.city,
        province: o.shippingAddress.province,
        totalOrders: 1,
        paidOrders: isPaid ? 1 : 0,
        totalSpentIdr: isPaid ? o.totalIdr : 0,
        lastOrderAt: orderDate,
        channels: [o.channelType],
      });
    } else {
      existing.totalOrders += 1;
      if (isPaid) {
        existing.paidOrders += 1;
        existing.totalSpentIdr += o.totalIdr;
      }
      if (orderDate > existing.lastOrderAt) {
        existing.lastOrderAt = orderDate;
        existing.name = o.customerName;
        existing.city = o.shippingAddress.city;
        existing.province = o.shippingAddress.province;
        if (o.customerEmail) existing.email = o.customerEmail;
      }
      if (!existing.channels.includes(o.channelType)) {
        existing.channels.push(o.channelType);
      }
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => b.totalSpentIdr - a.totalSpentIdr || b.totalOrders - a.totalOrders,
  );
}

export async function getCustomerDirectory(): Promise<CustomerSummaryRow[]> {
  if (!process.env.DATABASE_URL) return [];
  const db = getDb();
  const rows = await db
    .select()
    .from(orders)
    .orderBy(desc(orders.orderedAt))
    .limit(500);
  return aggregateCustomerRows(rows);
}
