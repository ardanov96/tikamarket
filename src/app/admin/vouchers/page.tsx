import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { vouchers } from "@/db/schema";
import { VouchersManager } from "@/components/admin/vouchers-manager";

export const dynamic = "force-dynamic";

export default async function AdminVouchersPage() {
  const db = getDb();
  const rows = await db
    .select()
    .from(vouchers)
    .orderBy(desc(vouchers.createdAt));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Promo &amp; Voucher</h1>
        <p className="text-sm text-[#3f5f4b]">
          Kelola kode diskon panen, potongan persentase, dan subsidi ongkir checkout.
        </p>
      </div>
      <VouchersManager initialVouchers={rows} />
    </div>
  );
}
