import test from "node:test";
import assert from "node:assert/strict";
import { HOME_FAQS } from "../src/lib/faq";
import {
  buildArticleJsonLd,
  buildBlogJsonLd,
  buildFaqJsonLd,
  buildItemListJsonLd,
  buildProductJsonLd,
  buildStoreJsonLd,
  buildWebSiteJsonLd,
} from "../src/lib/seo";
import { SAMPLE_ARTICLES, SAMPLE_PRODUCTS } from "../src/lib/sample-catalog";
import { getFallbackProductReviews } from "../src/lib/sample-reviews";

test("Schema JSON-LD homepage (GroceryStore, WebSite SearchAction, FAQPage) valid", () => {
  const store = buildStoreJsonLd();
  assert.equal(store["@type"], "GroceryStore");
  assert.equal(store.name, "Tika Farms");
  assert.equal(store.inLanguage, "id-ID");

  const website = buildWebSiteJsonLd();
  assert.equal(website["@type"], "WebSite");
  assert.ok(website.potentialAction.target.urlTemplate.includes("/produk?q="));

  const faq = buildFaqJsonLd(HOME_FAQS);
  assert.equal(faq["@type"], "FAQPage");
  assert.equal(faq.mainEntity.length, HOME_FAQS.length);
});

test("Schema JSON-LD produk, katalog, dan blog menyertakan aggregateRating & wordCount", () => {
  const item = SAMPLE_PRODUCTS[0];
  const reviews = getFallbackProductReviews(item.product.id, item.product.slug);
  const productLd = buildProductJsonLd(item, reviews);
  assert.equal(productLd["@type"], "Product");
  assert.ok("aggregateRating" in productLd);
  assert.equal(productLd.aggregateRating?.reviewCount, reviews.length);

  const itemListLd = buildItemListJsonLd(SAMPLE_PRODUCTS);
  assert.equal(itemListLd["@type"], "CollectionPage");
  assert.equal(itemListLd.mainEntity.numberOfItems, SAMPLE_PRODUCTS.length);

  const blogLd = buildBlogJsonLd(SAMPLE_ARTICLES);
  assert.equal(blogLd["@type"], "Blog");
  assert.equal(blogLd.blogPost.length, SAMPLE_ARTICLES.length);

  const articleLd = buildArticleJsonLd(SAMPLE_ARTICLES[0]);
  assert.equal(articleLd["@type"], "BlogPosting");
  assert.equal(articleLd.inLanguage, "id-ID");
  assert.ok(articleLd.wordCount > 100);
});
