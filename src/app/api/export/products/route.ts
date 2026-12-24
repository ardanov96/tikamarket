import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { products } from "@/db/schema";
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
  const rows = await db
    .select()
    .from(products)
    .orderBy(desc(products.updatedAt));

  const header = [
    "SKU",
    "Nama Produk",
    "Kategori",
    "Asal",
    "Penyimpanan",
    "Umur Simpan (Hari)",
    "Kemasan Dingin",
    "Harga IDR",
    "Berat (Gram)",
    "Stok Aktif",
    "Status",
  ].join(",");

  const lines = rows.map((p) =>
    [
      csvCell(p.sku),
      csvCell(p.name),
      csvCell(p.category),
      csvCell(p.origin),
      csvCell(p.storageType),
      csvCell(p.shelfLifeDays),
      csvCell(p.requiresColdPackaging ? "Ya" : "Tidak"),
      csvCell(p.basePriceIdr),
      csvCell(p.weightGrams),
      csvCell(p.stock),
      csvCell(p.status),
    ].join(","),
  );

  const csv = [header, ...lines].join("\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="tika-fresh-products-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
