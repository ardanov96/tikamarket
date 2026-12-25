import {
  mysqlTable,
  mysqlEnum,
  varchar,
  text,
  int,
  timestamp,
  index,
} from "drizzle-orm/mysql-core";
import { orders } from "./orders";

export const claimIssueTypeEnum = mysqlEnum("claim_issue_type", [
  "damaged",
  "melted_not_cold",
  "rotten",
  "missing_item",
  "other",
]);

export const claimResolutionEnum = mysqlEnum("claim_resolution", [
  "refund",
  "reship",
  "voucher",
]);

export const claimStatusEnum = mysqlEnum("claim_status", [
  "pending",
  "approved_refund",
  "approved_reship",
  "rejected",
]);

export const freshnessClaims = mysqlTable(
  "freshness_claims",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    orderId: varchar("order_id", { length: 36 })
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    orderNumber: varchar("order_number", { length: 64 }).notNull(),
    customerName: varchar("customer_name", { length: 191 }).notNull(),
    customerPhone: varchar("customer_phone", { length: 32 }).notNull(),
    customerEmail: varchar("customer_email", { length: 191 }),
    issueType: claimIssueTypeEnum.notNull().default("damaged"),
    description: text("description").notNull(),
    evidenceUrl: text("evidence_url"),
    requestedResolution: claimResolutionEnum.notNull().default("refund"),
    status: claimStatusEnum.notNull().default("pending"),
    refundAmountIdr: int("refund_amount_idr").notNull().default(0),
    adminNotes: text("admin_notes"),
    reviewedBy: varchar("reviewed_by", { length: 191 }),
    reviewedAt: timestamp("reviewed_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (table) => [
    index("claims_order_idx").on(table.orderId),
    index("claims_status_idx").on(table.status, table.createdAt),
  ],
);

export type FreshnessClaim = typeof freshnessClaims.$inferSelect;
export type NewFreshnessClaim = typeof freshnessClaims.$inferInsert;
