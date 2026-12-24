import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  channelProducts,
  channels,
  products,
  syncJobs,
} from "@/db/schema";
import { getChannelAdapter } from "@/lib/integrations/registry";

/**
 * Sinkronkan perubahan stok master/FEFO ke seluruh channel aktif yang terhubung.
 */
export async function syncProductStockToChannels(productId: string) {
  const db = getDb();

  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);

  if (!product) return [];

  const mappings = await db
    .select({
      mapping: channelProducts,
      channel: channels,
    })
    .from(channelProducts)
    .innerJoin(channels, eq(channelProducts.channelId, channels.id))
    .where(
      and(
        eq(channelProducts.productId, productId),
        eq(channels.isActive, true),
      ),
    );

  const results = [];

  for (const { mapping, channel } of mappings) {
    const adapter = getChannelAdapter(channel.type);
    if (!adapter) continue;

    try {
      const res = await adapter.updateStock(
        {
          credentials: channel.credentials,
          config: channel.config ?? {},
        },
        {
          externalProductId: mapping.externalId,
          masterStock: product.stock,
        },
      );

      await db
        .update(channelProducts)
        .set({
          externalStock: res.pushedStock,
          syncStatus: "synced",
          lastSyncedAt: new Date(),
          syncError: null,
        })
        .where(eq(channelProducts.id, mapping.id));

      await db.insert(syncJobs).values({
        type: "stock_sync",
        status: "success",
        productId,
        channelId: channel.id,
        payload: {
          mode: res.mode,
          pushedStock: res.pushedStock,
          note: res.note,
        },
        startedAt: new Date(),
        completedAt: new Date(),
      });

      results.push({ channelId: channel.id, ok: true, ...res });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Sync stok gagal";
      await db
        .update(channelProducts)
        .set({
          syncStatus: "failed",
          syncError: message,
        })
        .where(eq(channelProducts.id, mapping.id));

      await db.insert(syncJobs).values({
        type: "stock_sync",
        status: "failed",
        productId,
        channelId: channel.id,
        error: message,
        startedAt: new Date(),
        completedAt: new Date(),
      });

      results.push({ channelId: channel.id, ok: false, error: message });
    }
  }

  return results;
}
