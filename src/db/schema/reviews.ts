import {
  mysqlTable,
  varchar,
  text,
  int,
  boolean,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/mysql-core";
import { orders } from "./orders";
import { products } from "./products";

export const productReviews = mysqlTable(
  "product_reviews",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    productId: varchar("product_id", { length: 36 })
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    orderId: varchar("order_id", { length: 36 })
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    orderNumber: varchar("order_number", { length: 64 }).notNull(),
    reviewerName: varchar("reviewer_name", { length: 191 }).notNull(),
    reviewerCity: varchar("reviewer_city", { length: 120 }).notNull(),
    courierLabel: varchar("courier_label", { length: 80 }),
    rating: int("rating").notNull(),
    comment: text("comment").notNull(),
    isPublished: boolean("is_published").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("reviews_product_idx").on(table.productId, table.isPublished),
    uniqueIndex("reviews_order_product_uniq").on(table.orderId, table.productId),
  ],
);

export type ProductReview = typeof productReviews.$inferSelect;
export type NewProductReview = typeof productReviews.$inferInsert;
