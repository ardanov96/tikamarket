import { asc, desc } from "drizzle-orm";
import { getDb } from "@/db";
import { cmsArticles, cmsBanners, cmsPages } from "@/db/schema";
import { CmsManager } from "@/components/admin/cms-manager";

export const dynamic = "force-dynamic";

export default async function AdminCmsPage() {
  let banners: (typeof cmsBanners.$inferSelect)[] = [];
  let pages: (typeof cmsPages.$inferSelect)[] = [];
  let articles: (typeof cmsArticles.$inferSelect)[] = [];
  let dbReady = Boolean(process.env.DATABASE_URL);

  if (dbReady) {
    try {
      const db = getDb();
      [banners, pages, articles] = await Promise.all([
        db.select().from(cmsBanners).orderBy(asc(cmsBanners.sortOrder), desc(cmsBanners.createdAt)),
        db.select().from(cmsPages).orderBy(desc(cmsPages.updatedAt)),
        db.select().from(cmsArticles).orderBy(desc(cmsArticles.createdAt)),
      ]);
    } catch {
      dbReady = false;
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Konten &amp; Banner</h1>
        <p className="text-sm text-[#3f5f4b]">
          Kelola banner beranda, halaman info, dan artikel blog.
        </p>
      </div>

      {!dbReady && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
          Database MySQL belum terhubung (`DATABASE_URL` kosong atau migrasi belum dijalankan). Isi `.env.local` dan jalankan `pnpm db:migrate` untuk menyimpan perubahan CMS.
        </div>
      )}

      <CmsManager banners={banners} pages={pages} articles={articles} />
    </div>
  );
}
