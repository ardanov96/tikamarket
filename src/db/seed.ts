import { existsSync } from "node:fs";
import { and, eq } from "drizzle-orm";
import { getDb } from "./index";
import {
  cmsArticles,
  cmsBanners,
  cmsPages,
  inventoryBatches,
  orders,
  productImages,
  productReviews,
  products,
  vouchers,
} from "./schema";
import { syncProductStockFromBatches } from "../lib/inventory/fefo";
import {
  SAMPLE_ARTICLES,
  SAMPLE_BANNERS,
  SAMPLE_PAGES,
  SAMPLE_PRODUCTS,
} from "../lib/sample-catalog";
import {
  SAMPLE_REVIEW_ITEMS,
  SAMPLE_REVIEW_ORDERS,
} from "../lib/sample-reviews";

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
        metadata: p.metadata,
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

  const sampleVouchers = [
    {
      code: "PUPUANSEGAR",
      description: "Potongan langsung Rp 15.000 belanja hasil kebun Pupuan",
      discountType: "fixed_amount" as const,
      discountValue: 15000,
      minSubtotalIdr: 100000,
    },
    {
      code: "SUBSIDIONGKIR",
      description: "Subsidi ongkir dingin & instan hingga Rp 15.000",
      discountType: "free_shipping" as const,
      discountValue: 15000,
      minSubtotalIdr: 120000,
    },
  ];

  for (const v of sampleVouchers) {
    const existing = await db
      .select({ id: vouchers.id })
      .from(vouchers)
      .where(eq(vouchers.code, v.code))
      .limit(1);
    if (existing.length === 0) {
      await db.insert(vouchers).values({
        code: v.code,
        description: v.description,
        discountType: v.discountType,
        discountValue: v.discountValue,
        minSubtotalIdr: v.minSubtotalIdr,
        isActive: true,
      });
    }
  }

  // Seed 3 sample delivered orders & 24 ulasan terverifikasi lintas 10 produk
  const orderIdBySlot = new Map<number, string>();
  for (const so of SAMPLE_REVIEW_ORDERS) {
    const existingOrder = await db
      .select({ id: orders.id })
      .from(orders)
      .where(eq(orders.orderNumber, so.orderNumber))
      .limit(1);

    if (existingOrder[0]?.id) {
      orderIdBySlot.set(so.slot, existingOrder[0].id);
    } else {
      const orderId = crypto.randomUUID();
      await db.insert(orders).values({
        id: orderId,
        orderNumber: so.orderNumber,
        channelType: "webstore",
        customerName: so.customerName,
        customerPhone: so.customerPhone,
        shippingAddress: {
          name: so.customerName,
          phone: so.customerPhone,
          address: "Alamat Pelanggan Terverifikasi",
          city: so.city,
          province: so.province,
          postalCode: so.postalCode,
        },
        shippingSegment:
          so.province === "Bali" ? "local_instant" : "domestic_perishable",
        courierCode: so.courierCode,
        courierService: so.courierService,
        subtotalIdr: 120000,
        shippingCostIdr: 15000,
        packagingFeeIdr: 5000,
        totalIdr: 140000,
        status: "delivered",
        paymentStatus: "paid",
      });
      orderIdBySlot.set(so.slot, orderId);
    }
  }

  for (const rev of SAMPLE_REVIEW_ITEMS) {
    const orderId = orderIdBySlot.get(rev.orderSlot);
    if (!orderId) continue;
    const [prod] = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.slug, rev.productSlug))
      .limit(1);
    if (!prod) continue;

    const existingRev = await db
      .select({ id: productReviews.id })
      .from(productReviews)
      .where(
        and(
          eq(productReviews.orderId, orderId),
          eq(productReviews.productId, prod.id),
        ),
      )
      .limit(1);

    if (existingRev.length === 0) {
      await db.insert(productReviews).values({
        productId: prod.id,
        orderId,
        orderNumber: `TF-SEED-REV-0${rev.orderSlot}`,
        reviewerName: rev.reviewerName,
        reviewerCity: rev.reviewerCity,
        courierLabel: rev.courierLabel,
        rating: rev.rating,
        comment: rev.comment,
        isPublished: true,
        createdAt: new Date(now.getTime() - rev.daysAgo * 86400_000),
      });
    }
  }

  console.log("Seed 10 produk, 10 blog, 2 voucher, & 24 ulasan tika-fresh selesai.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed gagal:", err);
  process.exit(1);
});
