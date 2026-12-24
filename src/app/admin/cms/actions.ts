"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { cmsArticles, cmsBanners, cmsPages } from "@/db/schema";
import { assertAdminSession } from "@/lib/admin-auth";
import { slugify } from "@/lib/utils";

const bannerSchema = z.object({
  title: z.string().min(2, "Judul banner minimal 2 karakter").max(191),
  subtitle: z.string().max(500).optional(),
  imageUrl: z.string().min(1, "URL/gambar banner wajib diisi"),
  ctaLabel: z.string().max(64).optional(),
  ctaHref: z.string().max(191).optional(),
  position: z.enum(["hero", "promo_strip", "origin"]).default("hero"),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

export async function createBannerAction(input: z.infer<typeof bannerSchema>) {
  await assertAdminSession();
  const parsed = bannerSchema.parse(input);
  const db = getDb();

  await db.insert(cmsBanners).values({
    title: parsed.title,
    subtitle: parsed.subtitle || null,
    imageUrl: parsed.imageUrl,
    ctaLabel: parsed.ctaLabel || null,
    ctaHref: parsed.ctaHref || null,
    position: parsed.position,
    sortOrder: parsed.sortOrder,
    isActive: true,
  });

  revalidatePath("/admin/cms");
  revalidatePath("/");
}

export async function toggleBannerAction(id: string, isActive: boolean) {
  await assertAdminSession();
  const db = getDb();
  await db
    .update(cmsBanners)
    .set({ isActive: !isActive })
    .where(eq(cmsBanners.id, id));
  revalidatePath("/admin/cms");
  revalidatePath("/");
}

export async function deleteBannerAction(id: string) {
  await assertAdminSession();
  const db = getDb();
  await db.delete(cmsBanners).where(eq(cmsBanners.id, id));
  revalidatePath("/admin/cms");
  revalidatePath("/");
}

const pageSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(2, "Judul halaman wajib diisi").max(191),
  slug: z.string().min(2).max(191).optional(),
  content: z.string().min(10, "Konten minimal 10 karakter"),
  metaDescription: z.string().max(300).optional(),
  isPublished: z.boolean().default(true),
});

export async function upsertPageAction(input: z.infer<typeof pageSchema>) {
  await assertAdminSession();
  const parsed = pageSchema.parse(input);
  const slug = slugify(parsed.slug || parsed.title);
  const db = getDb();

  try {
    if (parsed.id) {
      await db
        .update(cmsPages)
        .set({
          title: parsed.title,
          slug,
          content: parsed.content,
          metaDescription: parsed.metaDescription || null,
          isPublished: parsed.isPublished,
        })
        .where(eq(cmsPages.id, parsed.id));
    } else {
      await db.insert(cmsPages).values({
        title: parsed.title,
        slug,
        content: parsed.content,
        metaDescription: parsed.metaDescription || null,
        isPublished: parsed.isPublished,
      });
    }
  } catch (err) {
    if ((err as { code?: string })?.code === "ER_DUP_ENTRY") {
      throw new Error("Slug halaman CMS sudah digunakan.");
    }
    throw err;
  }

  revalidatePath("/admin/cms");
  revalidatePath(`/info/${slug}`);
}

export async function deletePageAction(id: string) {
  await assertAdminSession();
  const db = getDb();
  await db.delete(cmsPages).where(eq(cmsPages.id, id));
  revalidatePath("/admin/cms");
}

const articleSchema = z.object({
  title: z.string().min(3, "Judul artikel minimal 3 karakter").max(191),
  slug: z.string().max(191).optional(),
  excerpt: z.string().max(500).optional(),
  content: z.string().min(20, "Isi artikel minimal 20 karakter"),
  coverImageUrl: z.string().optional(),
  authorName: z.string().max(120).default("Tim Tika Fresh"),
  isPublished: z.boolean().default(true),
});

export async function createArticleAction(input: z.infer<typeof articleSchema>) {
  await assertAdminSession();
  const parsed = articleSchema.parse(input);
  const slug = slugify(parsed.slug || parsed.title);
  const db = getDb();

  await db.insert(cmsArticles).values({
    title: parsed.title,
    slug,
    excerpt: parsed.excerpt || null,
    content: parsed.content,
    coverImageUrl: parsed.coverImageUrl || null,
    authorName: parsed.authorName,
    isPublished: parsed.isPublished,
    publishedAt: parsed.isPublished ? new Date() : null,
  });

  revalidatePath("/admin/cms");
}

export async function toggleArticlePublishAction(id: string, isPublished: boolean) {
  await assertAdminSession();
  const db = getDb();
  await db
    .update(cmsArticles)
    .set({
      isPublished: !isPublished,
      publishedAt: !isPublished ? new Date() : null,
    })
    .where(eq(cmsArticles.id, id));
  revalidatePath("/admin/cms");
}

export async function deleteArticleAction(id: string) {
  await assertAdminSession();
  const db = getDb();
  await db.delete(cmsArticles).where(eq(cmsArticles.id, id));
  revalidatePath("/admin/cms");
}
