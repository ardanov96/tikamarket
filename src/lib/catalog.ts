import { and, asc, desc, eq, gt, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import {
  cmsArticles,
  cmsBanners,
  cmsPages,
  inventoryBatches,
  productImages,
  productReviews,
  products,
  productVariants,
  type CmsArticle,
  type CmsBanner,
  type CmsPage,
  type ProductReview,
} from "@/db/schema";
import {
  SAMPLE_ARTICLES,
  SAMPLE_BANNERS,
  SAMPLE_PAGES,
  SAMPLE_PRODUCTS,
  type PublicProductItem,
} from "@/lib/sample-catalog";
import { getFallbackProductReviews } from "@/lib/sample-reviews";

export type { PublicProductItem };

async function fetchDbProducts(): Promise<PublicProductItem[] | null> {
  if (!process.env.DATABASE_URL) return null;
  try {
    const db = getDb();
    const prodRows = await db
      .select()
      .from(products)
      .where(eq(products.status, "active"))
      .orderBy(desc(products.updatedAt));

    if (prodRows.length === 0) return [];

    const ids = prodRows.map((p) => p.id);
    const now = new Date();

    const [images, variants, batches] = await Promise.all([
      db
        .select()
        .from(productImages)
        .where(inArray(productImages.productId, ids))
        .orderBy(asc(productImages.position)),
      db
        .select()
        .from(productVariants)
        .where(inArray(productVariants.productId, ids)),
      db
        .select()
        .from(inventoryBatches)
        .where(
          and(
            inArray(inventoryBatches.productId, ids),
            gt(inventoryBatches.qtyRemaining, 0),
            gt(inventoryBatches.expiryDate, now),
          ),
        )
        .orderBy(asc(inventoryBatches.expiryDate)),
    ]);

    return prodRows.map((product) => {
      const prodBatches = batches.filter((b) => b.productId === product.id);
      const earliestExpiry = prodBatches[0]?.expiryDate ?? null;
      const latestHarvest =
        prodBatches.length > 0
          ? prodBatches.reduce(
              (latest, b) => (b.harvestDate > latest ? b.harvestDate : latest),
              prodBatches[0].harvestDate,
            )
          : null;

      return {
        product,
        images: images.filter((i) => i.productId === product.id),
        variants: variants.filter((v) => v.productId === product.id),
        earliestExpiry,
        latestHarvest,
      };
    });
  } catch {
    return null;
  }
}

export async function listPublicProducts(): Promise<{
  items: PublicProductItem[];
  usingSampleData: boolean;
}> {
  const dbItems = await fetchDbProducts();
  if (dbItems === null || dbItems.length === 0) {
    return { items: SAMPLE_PRODUCTS, usingSampleData: true };
  }
  return { items: dbItems, usingSampleData: false };
}

export async function getPublicProductBySlug(
  slug: string,
): Promise<PublicProductItem | null> {
  const { items } = await listPublicProducts();
  return items.find((item) => item.product.slug === slug) ?? null;
}

export async function getHomeCmsData(): Promise<{
  banners: CmsBanner[];
  articles: CmsArticle[];
  pages: CmsPage[];
}> {
  if (!process.env.DATABASE_URL) {
    return {
      banners: SAMPLE_BANNERS,
      articles: SAMPLE_ARTICLES,
      pages: SAMPLE_PAGES,
    };
  }

  try {
    const db = getDb();
    const [banners, articles, pages] = await Promise.all([
      db
        .select()
        .from(cmsBanners)
        .where(eq(cmsBanners.isActive, true))
        .orderBy(asc(cmsBanners.sortOrder), desc(cmsBanners.createdAt)),
      db
        .select()
        .from(cmsArticles)
        .where(eq(cmsArticles.isPublished, true))
        .orderBy(desc(cmsArticles.publishedAt))
        .limit(3),
      db
        .select()
        .from(cmsPages)
        .where(eq(cmsPages.isPublished, true))
        .orderBy(asc(cmsPages.title)),
    ]);

    return {
      banners: banners.length > 0 ? banners : SAMPLE_BANNERS,
      articles: articles.length > 0 ? articles : SAMPLE_ARTICLES,
      pages: pages.length > 0 ? pages : SAMPLE_PAGES,
    };
  } catch {
    return {
      banners: SAMPLE_BANNERS,
      articles: SAMPLE_ARTICLES,
      pages: SAMPLE_PAGES,
    };
  }
}

export async function getPublicPageBySlug(slug: string): Promise<CmsPage | null> {
  if (process.env.DATABASE_URL) {
    try {
      const db = getDb();
      const [page] = await db
        .select()
        .from(cmsPages)
        .where(and(eq(cmsPages.slug, slug), eq(cmsPages.isPublished, true)))
        .limit(1);
      if (page) return page;
    } catch {
      // Fallback ke sample pages
    }
  }
  return SAMPLE_PAGES.find((p) => p.slug === slug) ?? null;
}

export async function listPublishedArticles(): Promise<CmsArticle[]> {
  if (process.env.DATABASE_URL) {
    try {
      const db = getDb();
      const rows = await db
        .select()
        .from(cmsArticles)
        .where(eq(cmsArticles.isPublished, true))
        .orderBy(desc(cmsArticles.publishedAt));
      if (rows.length > 0) return rows;
    } catch {
      // Fallback ke sample articles
    }
  }
  return SAMPLE_ARTICLES;
}

export async function listProductReviews(
  productId: string,
  productSlug?: string,
): Promise<ProductReview[]> {
  if (process.env.DATABASE_URL) {
    try {
      const db = getDb();
      const rows = await db
        .select()
        .from(productReviews)
        .where(
          and(
            eq(productReviews.productId, productId),
            eq(productReviews.isPublished, true),
          ),
        )
        .orderBy(desc(productReviews.createdAt))
        .limit(20);
      if (rows.length > 0) return rows;
    } catch {
      // Fallback ke sample reviews
    }
  }
  return getFallbackProductReviews(productId, productSlug);
}

export async function getPublicArticleBySlug(
  slug: string,
): Promise<CmsArticle | null> {
  if (process.env.DATABASE_URL) {
    try {
      const db = getDb();
      const [article] = await db
        .select()
        .from(cmsArticles)
        .where(and(eq(cmsArticles.slug, slug), eq(cmsArticles.isPublished, true)))
        .limit(1);
      if (article) return article;
    } catch {
      // Fallback ke sample articles
    }
  }
  return SAMPLE_ARTICLES.find((a) => a.slug === slug) ?? null;
}
