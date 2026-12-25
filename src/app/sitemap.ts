import type { MetadataRoute } from "next";
import {
  getHomeCmsData,
  listPublicProducts,
  listPublishedArticles,
} from "@/lib/catalog";
import { getSiteUrl, toAbsoluteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();

  const [{ items }, { pages }, articles] = await Promise.all([
    listPublicProducts(),
    getHomeCmsData(),
    listPublishedArticles(),
  ]);

  const latestProductDate =
    items.length > 0
      ? new Date(
          Math.max(...items.map((i) => new Date(i.product.updatedAt).getTime())),
        )
      : new Date();
  const latestArticleDate =
    articles.length > 0
      ? new Date(
          Math.max(...articles.map((a) => new Date(a.updatedAt).getTime())),
        )
      : new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified:
        latestProductDate > latestArticleDate
          ? latestProductDate
          : latestArticleDate,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/produk`,
      lastModified: latestProductDate,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: latestArticleDate,
      changeFrequency: "weekly",
      priority: 0.85,
    },
  ];

  const productRoutes: MetadataRoute.Sitemap = items.map((item) => ({
    url: `${baseUrl}/produk/${item.product.slug}`,
    lastModified: new Date(item.product.updatedAt),
    changeFrequency: "daily",
    priority: 0.85,
    images: (item.images.length > 0
      ? item.images
      : [{ url: "/images/manggis-pupuan.jpg" }]
    ).map((img) => toAbsoluteUrl(img.url)),
  }));

  const pageRoutes: MetadataRoute.Sitemap = pages.map((page) => ({
    url: `${baseUrl}/info/${page.slug}`,
    lastModified: new Date(page.updatedAt),
    changeFrequency: "weekly",
    priority: page.slug === "tentang-pupuan" ? 0.9 : 0.75,
  }));

  const articleRoutes: MetadataRoute.Sitemap = articles.map((article) => ({
    url: `${baseUrl}/blog/${article.slug}`,
    lastModified: new Date(article.updatedAt),
    changeFrequency: "weekly",
    priority: 0.75,
    images: article.coverImageUrl
      ? [toAbsoluteUrl(article.coverImageUrl)]
      : [toAbsoluteUrl("/images/hero-pupuan.jpg")],
  }));

  return [...staticRoutes, ...productRoutes, ...pageRoutes, ...articleRoutes];
}
