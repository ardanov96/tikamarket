import type { PublicProductItem } from "@/lib/catalog";
import type { CmsArticle, ProductReview } from "@/db/schema";
import type { FaqEntry } from "@/lib/faq";

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "https://tikafarms.id").replace(
    /\/$/,
    "",
  );
}

export function toAbsoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const base = getSiteUrl();
  const normalized = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${base}${normalized}`;
}

export function buildStoreJsonLd() {
  const base = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "GroceryStore",
    name: "Tika Farms",
    url: base,
    logo: toAbsoluteUrl("/images/logo.jpeg"),
    image: toAbsoluteUrl("/images/hero-pupuan.jpg"),
    description:
      "Toko hasil perkebunan segar dataran tinggi Pupuan, Tabanan, Bali. Buah segar, sayur organik, rempah, kakao, dan kopi robusta dengan pengiriman Instant Bali dan Paxel berpendingin nasional.",
    telephone: "+62-856-4545-4897",
    priceRange: "Rp24.000 - Rp104.000",
    areaServed: "ID",
    inLanguage: "id-ID",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Pupuan",
      addressRegion: "Tabanan, Bali",
      addressCountry: "ID",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: -8.3167,
      longitude: 115.0167,
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
        ],
        opens: "07:00",
        closes: "17:00",
      },
    ],
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: toAbsoluteUrl(item.path),
    })),
  };
}

export function buildProductJsonLd(
  item: PublicProductItem,
  reviews: ProductReview[] = [],
) {
  const { product, images, variants } = item;
  const activePrice =
    variants.length > 0
      ? Math.min(...variants.map((v) => v.priceIdr))
      : product.basePriceIdr;
  const highPrice =
    variants.length > 0
      ? Math.max(...variants.map((v) => v.priceIdr))
      : product.basePriceIdr;
  const hasStock =
    variants.length > 0
      ? variants.some((v) => v.stock > 0)
      : product.stock > 0;
  const productUrl = toAbsoluteUrl(`/produk/${product.slug}`);
  const imageUrls = (images.length > 0 ? images : [{ url: "/images/manggis-pupuan.jpg" }]).map(
    (img) => toAbsoluteUrl(img.url),
  );

  const avgRating =
    reviews.length > 0
      ? Number(
          (
            reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
          ).toFixed(1),
        )
      : null;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    description:
      product.description ??
      `${product.name} hasil kebun ${product.origin}.`,
    image: imageUrls,
    category: product.category,
    brand: {
      "@type": "Brand",
      name: "Tika Farms Pupuan",
    },
    ...(avgRating !== null
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: avgRating,
            reviewCount: reviews.length,
          },
        }
      : {}),
    offers:
      variants.length > 1
        ? {
            "@type": "AggregateOffer",
            url: productUrl,
            priceCurrency: "IDR",
            lowPrice: activePrice,
            highPrice,
            offerCount: variants.length,
            availability: hasStock
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
          }
        : {
            "@type": "Offer",
            url: productUrl,
            priceCurrency: "IDR",
            price: activePrice,
            availability: hasStock
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
            itemCondition: "https://schema.org/NewCondition",
          },
  };
}

export function buildWebSiteJsonLd() {
  const base = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Tika Farms",
    url: base,
    inLanguage: "id-ID",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${base}/produk?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildFaqJsonLd(faqs: FaqEntry[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function buildItemListJsonLd(items: PublicProductItem[]) {
  const base = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Katalog Panen Pupuan — Tika Farms",
    url: `${base}/produk`,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.map((item, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        url: toAbsoluteUrl(`/produk/${item.product.slug}`),
        name: item.product.name,
      })),
    },
  };
}

export function buildBlogJsonLd(articles: CmsArticle[]) {
  const base = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "Blog Perkebunan Pupuan — Tika Farms",
    url: `${base}/blog`,
    inLanguage: "id-ID",
    blogPost: articles.slice(0, 12).map((art) => ({
      "@type": "BlogPosting",
      headline: art.title,
      url: toAbsoluteUrl(`/blog/${art.slug}`),
      datePublished: (art.publishedAt ?? art.createdAt).toISOString(),
    })),
  };
}

export function buildArticleJsonLd(article: CmsArticle) {
  const url = toAbsoluteUrl(`/blog/${article.slug}`);
  const wordCount = article.content.trim().split(/\s+/).filter(Boolean).length;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    description: article.excerpt ?? article.content.slice(0, 155),
    url,
    inLanguage: "id-ID",
    articleSection: "Perkebunan Pupuan & Panduan Kesegaran",
    wordCount,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    image: article.coverImageUrl
      ? [toAbsoluteUrl(article.coverImageUrl)]
      : [toAbsoluteUrl("/images/hero-pupuan.jpg")],
    datePublished: (article.publishedAt ?? article.createdAt).toISOString(),
    dateModified: article.updatedAt.toISOString(),
    author: {
      "@type": "Organization",
      name: article.authorName || "Tim Tika Farms",
    },
    publisher: {
      "@type": "Organization",
      name: "Tika Farms",
      logo: {
        "@type": "ImageObject",
        url: toAbsoluteUrl("/images/logo.jpeg"),
      },
    },
  };
}
