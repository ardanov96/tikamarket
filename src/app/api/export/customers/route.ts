import { NextResponse } from "next/server";
import { getCustomerDirectory } from "@/lib/analytics/customers";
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

  const customers = await getCustomerDirectory();

  const header = [
    "Nama",
    "No HP / WhatsApp",
    "Email",
    "Kota",
    "Provinsi",
    "Channel",
    "Total Order",
    "Order Lunas",
    "Total Belanja IDR",
    "Terakhir Order",
  ].join(",");

  const lines = customers.map((c) =>
    [
      csvCell(c.name),
      csvCell(c.phone),
      csvCell(c.email ?? ""),
      csvCell(c.city),
      csvCell(c.province),
      csvCell(c.channels.join("; ")),
      csvCell(c.totalOrders),
      csvCell(c.paidOrders),
      csvCell(c.totalSpentIdr),
      csvCell(c.lastOrderAt.toISOString()),
    ].join(","),
  );

  return new NextResponse([header, ...lines].join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="tika-farms-customers-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
