import {
  mysqlTable,
  mysqlEnum,
  varchar,
  timestamp,
  index,
} from "drizzle-orm/mysql-core";
import { products } from "./products";

export const restockChannelEnum = mysqlEnum("restock_channel", [
  "whatsapp",
  "email",
]);

export const restockAlerts = mysqlTable(
  "restock_alerts",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    productId: varchar("product_id", { length: 36 })
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    productSlug: varchar("product_slug", { length: 191 }).notNull(),
    productName: varchar("product_name", { length: 191 }).notNull(),
    contact: varchar("contact", { length: 191 }).notNull(),
    channel: restockChannelEnum.notNull().default("whatsapp"),
    notifiedAt: timestamp("notified_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("restock_product_pending_idx").on(table.productId, table.notifiedAt),
  ],
);

export type RestockAlert = typeof restockAlerts.$inferSelect;
