import {
  mysqlTable,
  mysqlEnum,
  varchar,
  int,
  boolean,
  timestamp,
  index,
} from "drizzle-orm/mysql-core";

export const voucherDiscountTypeEnum = mysqlEnum("discount_type", [
  "percent",
  "fixed_amount",
  "free_shipping",
]);

export const vouchers = mysqlTable(
  "vouchers",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    code: varchar("code", { length: 48 }).notNull().unique(),
    description: varchar("description", { length: 191 }).notNull(),
    discountType: voucherDiscountTypeEnum.notNull().default("fixed_amount"),
    discountValue: int("discount_value").notNull(),
    maxDiscountIdr: int("max_discount_idr"),
    minSubtotalIdr: int("min_subtotal_idr").notNull().default(0),
    usageLimit: int("usage_limit"),
    usedCount: int("used_count").notNull().default(0),
    startsAt: timestamp("starts_at"),
    expiresAt: timestamp("expires_at"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (table) => [index("vouchers_active_idx").on(table.isActive, table.code)],
);

export type Voucher = typeof vouchers.$inferSelect;
export type NewVoucher = typeof vouchers.$inferInsert;
