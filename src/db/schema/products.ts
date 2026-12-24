import {
  mysqlTable,
  mysqlEnum,
  varchar,
  text,
  timestamp,
  int,
  boolean,
  json,
  index,
} from "drizzle-orm/mysql-core";

export const productStatusEnum = mysqlEnum("product_status", [
  "draft",
  "active",
  "archived",
]);

export const storageTypeEnum = mysqlEnum("storage_type", [
  "ambient",
  "chiller",
  "frozen",
]);

export const products = mysqlTable(
  "products",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    sku: varchar("sku", { length: 64 }).notNull().unique(),
    slug: varchar("slug", { length: 191 }).notNull().unique(),
    name: varchar("name", { length: 191 }).notNull(),
    description: text("description"),
    category: varchar("category", { length: 64 }).notNull(),
    origin: varchar("origin", { length: 120 }).notNull().default("Pupuan, Tabanan, Bali"),

    // Atribut khusus produk perishable
    storageType: storageTypeEnum.notNull().default("chiller"),
    shelfLifeDays: int("shelf_life_days").notNull().default(5),
    requiresColdPackaging: boolean("requires_cold_packaging").notNull().default(true),
    packagingWeightGrams: int("packaging_weight_grams").notNull().default(150),
    allowedCourierSegments: json("allowed_courier_segments")
      .$type<Array<"local_instant" | "domestic_perishable">>()
      .notNull()
      .$defaultFn(() => ["local_instant", "domestic_perishable"]),

    basePriceIdr: int("base_price_idr").notNull(),
    costPriceIdr: int("cost_price_idr"),
    weightGrams: int("weight_grams").notNull().default(500),
    stock: int("stock").notNull().default(0),
    lowStockThreshold: int("low_stock_threshold").notNull().default(5),
    status: productStatusEnum.notNull().default("draft"),
    metadata: json("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (table) => [
    index("products_category_idx").on(table.category),
    index("products_status_idx").on(table.status),
  ],
);

export const productVariants = mysqlTable(
  "product_variants",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    productId: varchar("product_id", { length: 36 })
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: varchar("sku", { length: 64 }).notNull().unique(),
    name: varchar("name", { length: 120 }).notNull(),
    priceIdr: int("price_idr").notNull(),
    weightGrams: int("weight_grams").notNull().default(500),
    stock: int("stock").notNull().default(0),
    options: json("options").$type<Record<string, string>>(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (table) => [index("product_variants_product_idx").on(table.productId)],
);

export const productImages = mysqlTable(
  "product_images",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    productId: varchar("product_id", { length: 36 })
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    alt: varchar("alt", { length: 191 }),
    position: int("position").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("product_images_product_idx").on(table.productId)],
);

export const inventoryBatches = mysqlTable(
  "inventory_batches",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    productId: varchar("product_id", { length: 36 })
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    variantId: varchar("variant_id", { length: 36 }).references(
      () => productVariants.id,
      { onDelete: "cascade" },
    ),
    batchCode: varchar("batch_code", { length: 64 }).notNull(),
    harvestDate: timestamp("harvest_date").notNull(),
    expiryDate: timestamp("expiry_date").notNull(),
    qtyInitial: int("qty_initial").notNull(),
    qtyRemaining: int("qty_remaining").notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (table) => [
    index("inventory_batches_fefo_idx").on(table.productId, table.expiryDate),
    index("inventory_batches_variant_idx").on(table.variantId, table.expiryDate),
  ],
);

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type ProductVariant = typeof productVariants.$inferSelect;
export type ProductImage = typeof productImages.$inferSelect;
export type InventoryBatch = typeof inventoryBatches.$inferSelect;
