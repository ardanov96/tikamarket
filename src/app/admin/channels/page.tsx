import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  channelProducts,
  channels,
  products,
  productVariants,
  syncJobs,
} from "@/db/schema";
import { ChannelsClient } from "@/components/admin/channels-client";

export const dynamic = "force-dynamic";

export default async function AdminChannelsPage() {
  let paxelChannel: typeof channels.$inferSelect | null = null;
  let prodRows: (typeof products.$inferSelect)[] = [];
  let varRows: (typeof productVariants.$inferSelect)[] = [];
  let mapRows: (typeof channelProducts.$inferSelect)[] = [];
  let jobRows: (typeof syncJobs.$inferSelect)[] = [];
  let dbReady = Boolean(process.env.DATABASE_URL);

  if (dbReady) {
    try {
      const db = getDb();
      const [chRows, prods, vars, maps, jobs] = await Promise.all([
        db
          .select()
          .from(channels)
          .where(eq(channels.type, "paxel_market"))
          .limit(1),
        db.select().from(products).orderBy(desc(products.updatedAt)),
        db.select().from(productVariants),
        db.select().from(channelProducts),
        db
          .select()
          .from(syncJobs)
          .orderBy(desc(syncJobs.createdAt))
          .limit(15),
      ]);
      paxelChannel = chRows[0] ?? null;
      prodRows = prods;
      varRows = vars;
      mapRows = maps;
      jobRows = jobs;
    } catch {
      dbReady = false;
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Paxel Market &amp; Sinkronisasi Channel
        </h1>
        <p className="text-sm text-[#3f5f4b]">
          Kelola kuota stok Paxel Market dan catat/import order masuk agar stok pusat website &amp; batch FEFO tidak pernah bentrok.
        </p>
      </div>

      {!dbReady && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
          Database MySQL belum terhubung (`DATABASE_URL` kosong atau migrasi belum dijalankan).
        </div>
      )}

      <ChannelsClient
        paxelChannel={paxelChannel}
        products={prodRows}
        variants={varRows}
        mappings={mapRows}
        syncJobs={jobRows}
      />
    </div>
  );
}
