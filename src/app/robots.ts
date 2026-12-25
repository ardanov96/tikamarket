import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/produk", "/blog", "/info/", "/images/", "/videos/", "/feed.xml"],
        disallow: [
          "/admin",
          "/api/",
          "/checkout",
          "/akun",
          "/invoice/",
          "/lacak",
          "/login",
          "/register",
        ],
      },
    ],
    host: baseUrl,
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
