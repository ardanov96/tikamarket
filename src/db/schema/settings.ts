import {
  mysqlTable,
  varchar,
  int,
  double,
  json,
  boolean,
  timestamp,
  index,
} from "drizzle-orm/mysql-core";
import { users } from "./auth";

export const storeSettings = mysqlTable("store_settings", {
  id: varchar("id", { length: 32 }).primaryKey(), // singleton "default"
  cutoffHourWita: int("cutoff_hour_wita").notNull().default(12),
  maxDailyOrders: int("max_daily_orders").notNull().default(30),
  closedDates: json("closed_dates").$type<string[]>().notNull().$defaultFn(() => []),
  announcementText: varchar("announcement_text", { length: 240 }),
  updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
});

export const customerAddresses = mysqlTable(
  "customer_addresses",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    label: varchar("label", { length: 64 }).notNull(),
    recipientName: varchar("recipient_name", { length: 191 }).notNull(),
    recipientPhone: varchar("recipient_phone", { length: 32 }).notNull(),
    address: varchar("address", { length: 300 }).notNull(),
    district: varchar("district", { length: 120 }),
    city: varchar("city", { length: 120 }).notNull(),
    province: varchar("province", { length: 120 }).notNull(),
    postalCode: varchar("postal_code", { length: 16 }).notNull(),
    lat: double("lat"),
    lng: double("lng"),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("customer_addresses_user_idx").on(table.userId)],
);

export type StoreSettings = typeof storeSettings.$inferSelect;
export type CustomerAddress = typeof customerAddresses.$inferSelect;
