import Link from "next/link";
import { desc } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { getDb } from "@/db";
import { products, productVariants } from "@/db/schema";
import { ManualOrderForm } from "@/components/admin/manual-order-form";

export const dynamic = "force-dynamic";

export default async function NewManualOrderPage() {
  let prodRows: (typeof products.$inferSelect)[] = [];
  let varRows: (typeof productVariants.$inferSelect)[] = [];

  if (process.env.DATABASE_URL) {
    const db = getDb();
    [prodRows, varRows] = await Promise.all([
      db.select().from(products).orderBy(desc(products.updatedAt)),
      db.select().from(productVariants),
    ]);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#3f5f4b] hover:text-[#163d28]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Kembali
        </Link>
        <h1 className="text-2xl font-bold">Catat Order WhatsApp / Manual</h1>
      </div>
      <ManualOrderForm products={prodRows} variants={varRows} />
    </div>
  );
}
