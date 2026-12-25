import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { freshnessClaims } from "@/db/schema";
import { ClaimsManager } from "@/components/admin/claims-manager";

export const dynamic = "force-dynamic";

export default async function AdminClaimsPage() {
  const db = getDb();
  const rows = await db
    .select()
    .from(freshnessClaims)
    .orderBy(desc(freshnessClaims.createdAt));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Klaim Garansi Kesegaran 6 Jam
        </h1>
        <p className="text-sm text-[#3f5f4b]">
          Tinjau foto bukti kerusakan/mencair dari pelanggan dan proses refund atau pengiriman ulang.
        </p>
      </div>
      <ClaimsManager initialClaims={rows} />
    </div>
  );
}
