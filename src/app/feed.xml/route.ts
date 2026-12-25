import { NextResponse } from "next/server";
import { listPublishedArticles } from "@/lib/catalog";
import { getSiteUrl, toAbsoluteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const baseUrl = getSiteUrl();
  const articles = await listPublishedArticles();

  const itemsXml = articles
    .map((art) => {
      const link = `${baseUrl}/blog/${art.slug}`;
      const pubDate = new Date(art.publishedAt ?? art.createdAt).toUTCString();
      const summary = art.excerpt ?? art.content.slice(0, 180);
      const imageUrl = art.coverImageUrl
        ? toAbsoluteUrl(art.coverImageUrl)
        : toAbsoluteUrl("/images/hero-pupuan.jpg");

      return `    <item>
      <title>${escapeXml(art.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeXml(summary)}</description>
      <enclosure url="${escapeXml(imageUrl)}" type="image/jpeg" />
    </item>`;
    })
    .join("\n");

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Tika Farms — Blog Perkebunan Segar Pupuan, Bali</title>
    <link>${escapeXml(baseUrl)}/blog</link>
    <atom:link href="${escapeXml(baseUrl)}/feed.xml" rel="self" type="application/rss+xml" />
    <description>Panduan memilih, mematangkan, dan menyimpan buah tropis Pupuan, kopi robusta Bali, rempah organik, serta pengiriman Paxel Cold-Chain.</description>
    <language>id-ID</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(rssXml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=1800, s-maxage=3600",
    },
  });
}
