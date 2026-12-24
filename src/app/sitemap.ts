import type { MetadataRoute } from "next";
import {
  getHomeCmsData,
  listPublicProducts,
  listPublishedArticles,
} from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://tikafresh.id"
  ).replace(/\/$/, "");

  const [{ items }, { pages }, articles] = await Promise.all([
    listPublicProducts(),
    getHomeCmsData(),
    listPublishedArticles(),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    {
      url: `${baseUrl}/produk`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];

  const productRoutes: MetadataRoute.Sitemap = items.map((item) => ({
    url: `${baseUrl}/produk/${item.product.slug}`,
    lastModified: item.product.updatedAt,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  const pageRoutes: MetadataRoute.Sitemap = pages.map((page) => ({
    url: `${baseUrl}/info/${page.slug}`,
    lastModified: page.updatedAt,
    changeFrequency: "weekly",
    priority: page.slug === "tentang-pupuan" ? 0.85 : 0.7,
  }));

  const articleRoutes: MetadataRoute.Sitemap = articles.map((article) => ({
    url: `${baseUrl}/blog/${article.slug}`,
    lastModified: article.updatedAt,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  return [...staticRoutes, ...productRoutes, ...pageRoutes, ...articleRoutes];
}
