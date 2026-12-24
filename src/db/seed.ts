import { existsSync } from "node:fs";
import { eq } from "drizzle-orm";
import { getDb } from "./index";
import {
  cmsArticles,
  cmsBanners,
  cmsPages,
  inventoryBatches,
  productImages,
  products,
} from "./schema";
import { syncProductStockFromBatches } from "../lib/inventory/fefo";
import {
  SAMPLE_ARTICLES,
  SAMPLE_BANNERS,
  SAMPLE_PAGES,
  SAMPLE_PRODUCTS,
} from "../lib/sample-catalog";

if (!process.env.DATABASE_URL && existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

async function seed() {
  const db = getDb();
  const now = new Date();

  for (const item of SAMPLE_PRODUCTS) {
    const p = item.product;
    const existing = await db
      .select()
      .from(products)
      .where(eq(products.sku, p.sku))
      .limit(1);

    let productId = existing[0]?.id;
    if (!productId) {
      productId = crypto.randomUUID();
      await db.insert(products).values({
        id: productId,
        sku: p.sku,
        slug: p.slug,
        name: p.name,
        description: p.description,
        category: p.category,
        origin: p.origin,
        storageType: p.storageType,
        shelfLifeDays: p.shelfLifeDays,
        requiresColdPackaging: p.requiresColdPackaging,
        packagingWeightGrams: p.packagingWeightGrams,
        allowedCourierSegments: p.allowedCourierSegments,
        basePriceIdr: p.basePriceIdr,
        costPriceIdr: p.costPriceIdr,
        weightGrams: p.weightGrams,
        stock: 0,
        lowStockThreshold: p.lowStockThreshold,
        status: p.status,
      });

      const img = item.images[0];
      if (img) {
        await db.insert(productImages).values({
          productId,
          url: img.url,
          alt: img.alt,
          position: 0,
        });
      }

      const expiryDate = new Date(
        now.getTime() + p.shelfLifeDays * 86400_000,
      );
      await db.insert(inventoryBatches).values({
        productId,
        batchCode: `PANEN-${now.toISOString().slice(0, 10).replace(/-/g, "")}`,
        harvestDate: now,
        expiryDate,
        qtyInitial: p.stock,
        qtyRemaining: p.stock,
        notes: "Batch panen Pupuan",
      });
      await syncProductStockFromBatches(db, productId);
    }
  }

  const existingBanners = await db.select().from(cmsBanners).limit(1);
  if (existingBanners.length === 0) {
    const hero = SAMPLE_BANNERS[0];
    await db.insert(cmsBanners).values({
      title: hero.title,
      subtitle: hero.subtitle,
      imageUrl: hero.imageUrl,
      ctaLabel: hero.ctaLabel,
      ctaHref: hero.ctaHref,
      position: hero.position,
      isActive: true,
      sortOrder: 0,
    });
  }

  for (const pg of SAMPLE_PAGES) {
    const existing = await db
      .select({ id: cmsPages.id })
      .from(cmsPages)
      .where(eq(cmsPages.slug, pg.slug))
      .limit(1);
    if (existing.length === 0) {
      await db.insert(cmsPages).values({
        slug: pg.slug,
        title: pg.title,
        metaDescription: pg.metaDescription,
        content: pg.content,
        isPublished: true,
      });
    }
  }

  for (const art of SAMPLE_ARTICLES) {
    const existing = await db
      .select({ id: cmsArticles.id })
      .from(cmsArticles)
      .where(eq(cmsArticles.slug, art.slug))
      .limit(1);
    if (existing.length === 0) {
      await db.insert(cmsArticles).values({
        slug: art.slug,
        title: art.title,
        excerpt: art.excerpt,
        content: art.content,
        coverImageUrl: art.coverImageUrl,
        authorName: art.authorName,
        isPublished: true,
        publishedAt: art.publishedAt ?? now,
      });
    }
  }

  console.log("Seed 10 produk & 10 blog tika-fresh selesai.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed gagal:", err);
  process.exit(1);
});
