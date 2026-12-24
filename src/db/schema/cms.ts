import {
  mysqlTable,
  varchar,
  text,
  timestamp,
  boolean,
  int,
  index,
} from "drizzle-orm/mysql-core";

export const cmsBanners = mysqlTable(
  "cms_banners",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    title: varchar("title", { length: 191 }).notNull(),
    subtitle: text("subtitle"),
    imageUrl: text("image_url").notNull(),
    ctaLabel: varchar("cta_label", { length: 64 }),
    ctaHref: varchar("cta_href", { length: 191 }),
    position: varchar("position", { length: 32 }).notNull().default("hero"),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: int("sort_order").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (table) => [index("cms_banners_position_idx").on(table.position, table.isActive)],
);

export const cmsPages = mysqlTable("cms_pages", {
  id: varchar("id", { length: 36 })
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  slug: varchar("slug", { length: 191 }).notNull().unique(),
  title: varchar("title", { length: 191 }).notNull(),
  content: text("content").notNull(),
  metaDescription: varchar("meta_description", { length: 300 }),
  isPublished: boolean("is_published").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
});

export const cmsArticles = mysqlTable(
  "cms_articles",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    slug: varchar("slug", { length: 191 }).notNull().unique(),
    title: varchar("title", { length: 191 }).notNull(),
    excerpt: text("excerpt"),
    content: text("content").notNull(),
    coverImageUrl: text("cover_image_url"),
    authorName: varchar("author_name", { length: 120 }).notNull().default("Tim Tika Fresh"),
    isPublished: boolean("is_published").notNull().default(false),
    publishedAt: timestamp("published_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (table) => [index("cms_articles_published_idx").on(table.isPublished, table.publishedAt)],
);

export type CmsBanner = typeof cmsBanners.$inferSelect;
export type CmsPage = typeof cmsPages.$inferSelect;
export type CmsArticle = typeof cmsArticles.$inferSelect;
