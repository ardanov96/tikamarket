import {
  mysqlTable,
  mysqlEnum,
  varchar,
  text,
  timestamp,
  int,
  json,
  index,
  uniqueIndex,
} from "drizzle-orm/mysql-core";
import { users } from "./auth";
import { channels } from "./channels";
import { inventoryBatches, products, productVariants } from "./products";

export const shippingSegmentEnum = mysqlEnum("shipping_segment", [
  "local_instant",
  "domestic_perishable",
]);

export const orderStatusEnum = mysqlEnum("order_status", [
  "new",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
]);

export const paymentStatusEnum = mysqlEnum("payment_status", [
  "pending",
  "paid",
  "refunded",
  "failed",
]);

export interface ShippingAddress {
  name: string;
  phone: string;
  address: string;
  district?: string;
  city: string;
  province: string;
  postalCode: string;
  lat?: number;
  lng?: number;
  notes?: string;
}

export const orders = mysqlTable(
  "orders",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    orderNumber: varchar("order_number", { length: 64 }).notNull().unique(),
    userId: varchar("user_id", { length: 36 }).references(() => users.id, {
      onDelete: "set null",
    }),
    channelId: varchar("channel_id", { length: 36 }).references(
      () => channels.id,
      { onDelete: "set null" },
    ),
    channelType: varchar("channel_type", { length: 32 })
      .notNull()
      .default("webstore"),
    externalOrderId: varchar("external_order_id", { length: 120 }),

    customerName: varchar("customer_name", { length: 191 }).notNull(),
    customerPhone: varchar("customer_phone", { length: 32 }).notNull(),
    customerEmail: varchar("customer_email", { length: 191 }),

    shippingAddress: json("shipping_address")
      .$type<ShippingAddress>()
      .notNull(),
    shippingSegment: shippingSegmentEnum.notNull().default("domestic_perishable"),

    courierCode: varchar("courier_code", { length: 64 }),
    courierService: varchar("courier_service", { length: 120 }),
    trackingNumber: varchar("tracking_number", { length: 120 }),
    scheduledDeliveryDate: varchar("scheduled_delivery_date", { length: 16 }),

    subtotalIdr: int("subtotal_idr").notNull(),
    shippingCostIdr: int("shipping_cost_idr").notNull().default(0),
    packagingFeeIdr: int("packaging_fee_idr").notNull().default(0),
    voucherCode: varchar("voucher_code", { length: 48 }),
    discountIdr: int("discount_idr").notNull().default(0),
    totalIdr: int("total_idr").notNull(),

    status: orderStatusEnum.notNull().default("new"),
    paymentStatus: paymentStatusEnum.notNull().default("pending"),
    reservedUntil: timestamp("reserved_until"),

    notes: text("notes"),
    metadata: json("metadata").$type<Record<string, unknown>>(),
    orderedAt: timestamp("ordered_at").notNull().defaultNow(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (table) => [
    index("orders_channel_idx").on(table.channelId),
    uniqueIndex("orders_channel_external_idx").on(
      table.channelType,
      table.externalOrderId,
    ),
    index("orders_status_idx").on(table.status),
    index("orders_ordered_at_idx").on(table.orderedAt),
  ],
);

export const orderItems = mysqlTable(
  "order_items",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    orderId: varchar("order_id", { length: 36 })
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: varchar("product_id", { length: 36 }).references(
      () => products.id,
      { onDelete: "set null" },
    ),
    variantId: varchar("variant_id", { length: 36 }).references(
      () => productVariants.id,
      { onDelete: "set null" },
    ),
    batchId: varchar("batch_id", { length: 36 }).references(
      () => inventoryBatches.id,
      { onDelete: "set null" },
    ),
    sku: varchar("sku", { length: 64 }).notNull(),
    productName: varchar("product_name", { length: 191 }).notNull(),
    variantName: varchar("variant_name", { length: 120 }),
    quantity: int("quantity").notNull(),
    unitPriceIdr: int("unit_price_idr").notNull(),
    weightGrams: int("weight_grams").notNull(),
  },
  (table) => [index("order_items_order_idx").on(table.orderId)],
);

export const orderStatusHistory = mysqlTable(
  "order_status_history",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    orderId: varchar("order_id", { length: 36 })
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    fromStatus: varchar("from_status", { length: 32 }),
    toStatus: varchar("to_status", { length: 32 }).notNull(),
    changedBy: varchar("changed_by", { length: 191 }),
    reason: text("reason"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("order_status_history_order_idx").on(table.orderId)],
);

export const paymentTransactions = mysqlTable(
  "payment_transactions",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    orderId: varchar("order_id", { length: 36 })
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    provider: varchar("provider", { length: 32 }).notNull(),
    externalRef: varchar("external_ref", { length: 191 }).notNull().unique(),
    method: varchar("method", { length: 64 }),
    amountIdr: int("amount_idr").notNull(),
    status: paymentStatusEnum.notNull().default("pending"),
    rawPayload: json("raw_payload").$type<Record<string, unknown>>(),
    paidAt: timestamp("paid_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("payment_transactions_order_idx").on(table.orderId)],
);

export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type PaymentTransaction = typeof paymentTransactions.$inferSelect;
