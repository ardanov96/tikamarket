import {
  mysqlTable,
  mysqlEnum,
  varchar,
  text,
  timestamp,
  boolean,
  int,
  json,
  index,
  uniqueIndex,
  foreignKey,
} from "drizzle-orm/mysql-core";
import { products, productVariants } from "./products";

export const channelTypeEnum = mysqlEnum("channel_type", [
  "paxel_market",
  "tokopedia",
  "shopee",
  "tiktok",
  "instagram",
  "facebook",
  "whatsapp",
]);

export const channelStatusEnum = mysqlEnum("channel_status", [
  "connected",
  "disconnected",
  "error",
  "syncing",
]);

export const syncStatusEnum = mysqlEnum("sync_status", [
  "pending",
  "synced",
  "failed",
  "out_of_sync",
]);

export const channels = mysqlTable(
  "channels",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    type: channelTypeEnum.notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    credentials: json("credentials").$type<Record<string, string>>().notNull(),
    config: json("config").$type<Record<string, unknown>>(),
    status: channelStatusEnum.notNull().default("disconnected"),
    lastSyncAt: timestamp("last_sync_at"),
    lastError: text("last_error"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (table) => [
    index("channels_type_idx").on(table.type),
    index("channels_status_idx").on(table.status),
  ],
);

export const channelProducts = mysqlTable(
  "channel_products",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    channelId: varchar("channel_id", { length: 36 })
      .notNull()
      .references(() => channels.id, { onDelete: "cascade" }),
    productId: varchar("product_id", { length: 36 })
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    externalId: varchar("external_id", { length: 120 }).notNull(),
    externalUrl: text("external_url"),
    externalSku: varchar("external_sku", { length: 64 }),
    externalStock: int("external_stock"),
    syncStatus: syncStatusEnum.notNull().default("pending"),
    lastSyncedAt: timestamp("last_synced_at"),
    syncError: text("sync_error"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (table) => [
    uniqueIndex("channel_products_mapping_idx").on(
      table.channelId,
      table.productId,
    ),
    index("channel_products_external_idx").on(table.channelId, table.externalId),
  ],
);

export const channelProductVariants = mysqlTable(
  "channel_product_variants",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    channelProductId: varchar("channel_product_id", { length: 36 }).notNull(),
    productVariantId: varchar("product_variant_id", { length: 36 }).notNull(),
    externalVariantId: varchar("external_variant_id", { length: 120 }).notNull(),
    externalSku: varchar("external_sku", { length: 64 }),
    externalStock: int("external_stock"),
    syncStatus: syncStatusEnum.notNull().default("pending"),
    lastSyncedAt: timestamp("last_synced_at"),
    syncError: text("sync_error"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (table) => [
    foreignKey({
      name: "cpv_channel_product_fk",
      columns: [table.channelProductId],
      foreignColumns: [channelProducts.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "cpv_product_variant_fk",
      columns: [table.productVariantId],
      foreignColumns: [productVariants.id],
    }).onDelete("cascade"),
    uniqueIndex("cpv_mapping_idx").on(
      table.channelProductId,
      table.productVariantId,
    ),
  ],
);

export const syncJobs = mysqlTable(
  "sync_jobs",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    type: varchar("type", { length: 32 }).notNull(),
    status: varchar("status", { length: 24 }).notNull().default("pending"),
    productId: varchar("product_id", { length: 36 }).references(
      () => products.id,
      { onDelete: "cascade" },
    ),
    channelId: varchar("channel_id", { length: 36 }).references(
      () => channels.id,
      { onDelete: "cascade" },
    ),
    payload: json("payload").$type<Record<string, unknown>>(),
    error: text("error"),
    startedAt: timestamp("started_at"),
    completedAt: timestamp("completed_at"),
    retryCount: int("retry_count").notNull().default(0),
    lastRetryAt: timestamp("last_retry_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("sync_jobs_status_idx").on(table.status),
    index("sync_jobs_product_idx").on(table.productId),
  ],
);

export const webhookLogs = mysqlTable(
  "webhook_logs",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    channelType: varchar("channel_type", { length: 32 }).notNull(),
    eventType: varchar("event_type", { length: 64 }),
    status: varchar("status", { length: 32 }).notNull(),
    statusCode: varchar("status_code", { length: 16 }),
    payload: json("payload").$type<Record<string, unknown>>(),
    error: text("error"),
    durationMs: varchar("duration_ms", { length: 24 }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("webhook_logs_channel_idx").on(table.channelType, table.createdAt),
    index("webhook_logs_status_idx").on(table.status),
  ],
);

export type Channel = typeof channels.$inferSelect;
export type ChannelProduct = typeof channelProducts.$inferSelect;
export type SyncJob = typeof syncJobs.$inferSelect;
export type WebhookLog = typeof webhookLogs.$inferSelect;
