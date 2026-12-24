import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { orders } from "@/db/schema";
import { getSession } from "@/lib/auth";

function csvCell(value: unknown): string {
  const str = String(value ?? "").replace(/"/g, '""');
  return `"${str}"`;
}

export async function GET() {
  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session || (role !== "admin" && role !== "staff")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const rows = await db.select().from(orders).orderBy(desc(orders.orderedAt));

  const header = [
    "No Order",
    "Channel",
    "Tanggal",
    "Pelanggan",
    "No HP",
    "Kota",
    "Kurir",
    "Resi",
    "Total IDR",
    "Status Bayar",
    "Status Order",
  ].join(",");

  const lines = rows.map((o) =>
    [
      csvCell(o.orderNumber),
      csvCell(o.channelType),
      csvCell(new Date(o.orderedAt).toISOString()),
      csvCell(o.customerName),
      csvCell(o.customerPhone),
      csvCell(o.shippingAddress.city),
      csvCell(`${o.courierCode ?? ""} ${o.courierService ?? ""}`.trim()),
      csvCell(o.trackingNumber ?? ""),
      csvCell(o.totalIdr),
      csvCell(o.paymentStatus),
      csvCell(o.status),
    ].join(","),
  );

  return new NextResponse([header, ...lines].join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="tika-fresh-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
