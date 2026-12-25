"use client";

import { useState, useTransition } from "react";
import { Trash2, Eye, EyeOff, Plus } from "lucide-react";
import type { CmsArticle, CmsBanner, CmsPage } from "@/db/schema";
import {
  createArticleAction,
  createBannerAction,
  deleteArticleAction,
  deleteBannerAction,
  deletePageAction,
  toggleArticlePublishAction,
  toggleBannerAction,
  upsertPageAction,
} from "@/app/admin/cms/actions";
import { Button } from "@/components/ui/button";
import {
  Badge,
  FieldLabel,
  Input,
  SelectInput,
  Textarea,
} from "@/components/ui/form-controls";
import { ImageUploader } from "@/components/admin/image-uploader";
import { formatDateId } from "@/lib/utils";

type Tab = "banners" | "pages" | "articles";

export function CmsManager({
  banners,
  pages,
  articles,
}: {
  banners: CmsBanner[];
  pages: CmsPage[];
  articles: CmsArticle[];
}) {
  const [tab, setTab] = useState<Tab>("banners");
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);

  // Banner form state
  const [bTitle, setBTitle] = useState("");
  const [bSubtitle, setBSubtitle] = useState("");
  const [bImageUrl, setBImageUrl] = useState("");
  const [bCtaLabel, setBCtaLabel] = useState("Belanja Panen Segar");
  const [bCtaHref, setBCtaHref] = useState("/produk");
  const [bPosition, setBPosition] = useState<"hero" | "promo_strip" | "origin">("hero");

  // Page form state
  const [pTitle, setPTitle] = useState("");
  const [pSlug, setPSlug] = useState("");
  const [pMeta, setPMeta] = useState("");
  const [pContent, setPContent] = useState("");

  // Article form state
  const [aTitle, setATitle] = useState("");
  const [aExcerpt, setAExcerpt] = useState("");
  const [aCoverUrl, setACoverUrl] = useState("");
  const [aContent, setAContent] = useState("");

  function runAction(fn: () => Promise<void>, successMessage: string) {
    setFeedback(null);
    startTransition(async () => {
      try {
        await fn();
        setFeedback(successMessage);
      } catch (err) {
        setFeedback(err instanceof Error ? err.message : "Aksi gagal.");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 border-b border-[#c9dccd] pb-3">
        {(
          [
            { id: "banners", label: `Banner & Hero (${banners.length})` },
            { id: "pages", label: `Halaman Statis (${pages.length})` },
            { id: "articles", label: `Blog (${articles.length})` },
          ] as const
        ).map((item) => (
          <Button
            key={item.id}
            type="button"
            variant={tab === item.id ? "default" : "outline"}
            size="sm"
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {feedback && (
        <div className="rounded-lg border border-[#bfd4c3] bg-[#e2efe4] px-4 py-2.5 text-xs font-medium text-[#163d28]">
          {feedback}
        </div>
      )}

      {tab === "banners" && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            className="lg:col-span-5 rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4 h-fit"
            onSubmit={(e) => {
              e.preventDefault();
              runAction(async () => {
                await createBannerAction({
                  title: bTitle,
                  subtitle: bSubtitle,
                  imageUrl: bImageUrl,
                  ctaLabel: bCtaLabel,
                  ctaHref: bCtaHref,
                  position: bPosition,
                  sortOrder: banners.length,
                });
                setBTitle("");
                setBSubtitle("");
                setBImageUrl("");
              }, "Banner baru berhasil ditambahkan.");
            }}
          >
            <h2 className="font-semibold text-base">Tambah Banner Baru</h2>
            <div>
              <FieldLabel>Judul Banner</FieldLabel>
              <Input
                required
                value={bTitle}
                onChange={(e) => setBTitle(e.target.value)}
                placeholder="Panen Manggis & Durian Pupuan Minggu Ini"
              />
            </div>
            <div>
              <FieldLabel>Subjudul / Deskripsi Singkat</FieldLabel>
              <Textarea
                value={bSubtitle}
                onChange={(e) => setBSubtitle(e.target.value)}
                placeholder="Dipetik langsung dari kebun dataran tinggi Pupuan, kirim dingin ke seluruh kota."
              />
            </div>
            <div className="space-y-2">
              <FieldLabel>Gambar Banner</FieldLabel>
              <Input
                required
                value={bImageUrl}
                onChange={(e) => setBImageUrl(e.target.value)}
                placeholder="/uploads/... atau URL gambar"
              />
              <ImageUploader
                label="Upload dari Perangkat"
                onUploaded={(url) => setBImageUrl(url)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Posisi</FieldLabel>
                <SelectInput
                  value={bPosition}
                  onChange={(e) =>
                    setBPosition(e.target.value as "hero" | "promo_strip" | "origin")
                  }
                >
                  <option value="hero">Hero Utama</option>
                  <option value="promo_strip">Strip Promo</option>
                  <option value="origin">Cerita Pupuan</option>
                </SelectInput>
              </div>
              <div>
                <FieldLabel>Teks Tombol (CTA)</FieldLabel>
                <Input
                  value={bCtaLabel}
                  onChange={(e) => setBCtaLabel(e.target.value)}
                />
              </div>
            </div>
            <div>
              <FieldLabel>Link Tujuan (CTA Href)</FieldLabel>
              <Input
                value={bCtaHref}
                onChange={(e) => setBCtaHref(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={isPending} className="w-full">
              <Plus className="w-4 h-4" />
              Simpan Banner
            </Button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {banners.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#bfd4c3] bg-white p-8 text-center text-sm text-[#4b6b56]">
                Belum ada banner CMS. Tambahkan banner pertama di sebelah kiri.
              </div>
            ) : (
              banners.map((banner) => (
                <div
                  key={banner.id}
                  className="rounded-xl border border-[#c9dccd] bg-white p-4 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge tone={banner.isActive ? "success" : "neutral"}>
                        {banner.isActive ? "Aktif" : "Nonaktif"}
                      </Badge>
                      <Badge tone="info">{banner.position}</Badge>
                    </div>
                    <h3 className="font-semibold text-sm">{banner.title}</h3>
                    {banner.subtitle && (
                      <p className="text-xs text-[#3f5f4b]">{banner.subtitle}</p>
                    )}
                    <p className="text-[11px] text-[#76877c] break-all">
                      IMG: {banner.imageUrl}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isPending}
                      onClick={() =>
                        runAction(
                          () => toggleBannerAction(banner.id, banner.isActive),
                          "Status banner diperbarui.",
                        )
                      }
                    >
                      {banner.isActive ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={isPending}
                      onClick={() =>
                        runAction(
                          () => deleteBannerAction(banner.id),
                          "Banner dihapus.",
                        )
                      }
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "pages" && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            className="lg:col-span-5 rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4 h-fit"
            onSubmit={(e) => {
              e.preventDefault();
              runAction(async () => {
                await upsertPageAction({
                  title: pTitle,
                  slug: pSlug || undefined,
                  metaDescription: pMeta,
                  content: pContent,
                  isPublished: true,
                });
                setPTitle("");
                setPSlug("");
                setPMeta("");
                setPContent("");
              }, "Halaman statis berhasil disimpan.");
            }}
          >
            <h2 className="font-semibold text-base">Tambah Halaman CMS</h2>
            <div>
              <FieldLabel>Judul Halaman</FieldLabel>
              <Input
                required
                value={pTitle}
                onChange={(e) => setPTitle(e.target.value)}
                placeholder="Kebijakan Pengiriman Dingin (Paxel & Instant)"
              />
            </div>
            <div>
              <FieldLabel>Slug URL (opsional)</FieldLabel>
              <Input
                value={pSlug}
                onChange={(e) => setPSlug(e.target.value)}
                placeholder="pengiriman-dingin"
              />
            </div>
            <div>
              <FieldLabel>Meta Deskripsi SEO</FieldLabel>
              <Input
                value={pMeta}
                onChange={(e) => setPMeta(e.target.value)}
                placeholder="Informasi packing ice gel dan jadwal kirim dari Pupuan, Bali."
              />
            </div>
            <div>
              <FieldLabel>Isi Halaman (Markdown / Teks)</FieldLabel>
              <Textarea
                required
                rows={6}
                value={pContent}
                onChange={(e) => setPContent(e.target.value)}
                placeholder="Tulis informasi lengkap untuk pelanggan..."
              />
            </div>
            <Button type="submit" disabled={isPending} className="w-full">
              <Plus className="w-4 h-4" />
              Terbitkan Halaman
            </Button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {pages.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#bfd4c3] bg-white p-8 text-center text-sm text-[#4b6b56]">
                Belum ada halaman statis. Contoh yang disarankan: Tentang Pupuan, Pengiriman Dingin, FAQ Kesegaran.
              </div>
            ) : (
              pages.map((pg) => (
                <div
                  key={pg.id}
                  className="rounded-xl border border-[#c9dccd] bg-white p-4 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge tone={pg.isPublished ? "success" : "neutral"}>
                        {pg.isPublished ? "Terbit" : "Draft"}
                      </Badge>
                      <span className="text-xs font-mono text-[#4b6b56]">
                        /info/{pg.slug}
                      </span>
                    </div>
                    <h3 className="font-semibold text-sm">{pg.title}</h3>
                    <p className="text-xs text-[#3f5f4b] line-clamp-2">{pg.content}</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={isPending}
                    onClick={() =>
                      runAction(() => deletePageAction(pg.id), "Halaman dihapus.")
                    }
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "articles" && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            className="lg:col-span-5 rounded-xl border border-[#c9dccd] bg-white p-5 space-y-4 h-fit"
            onSubmit={(e) => {
              e.preventDefault();
              runAction(async () => {
                await createArticleAction({
                  title: aTitle,
                  excerpt: aExcerpt,
                  coverImageUrl: aCoverUrl,
                  content: aContent,
                  authorName: "Tim Tika Farms",
                  isPublished: true,
                });
                setATitle("");
                setAExcerpt("");
                setACoverUrl("");
                setAContent("");
              }, "Artikel berhasil diterbitkan.");
            }}
          >
            <h2 className="font-semibold text-base">Tulis Artikel Blog</h2>
            <div>
              <FieldLabel>Judul Artikel</FieldLabel>
              <Input
                required
                value={aTitle}
                onChange={(e) => setATitle(e.target.value)}
                placeholder="Mengenal Musim Panen Manggis Organik di Pupuan"
              />
            </div>
            <div>
              <FieldLabel>Ringkasan Singkat</FieldLabel>
              <Input
                value={aExcerpt}
                onChange={(e) => setAExcerpt(e.target.value)}
                placeholder="Kenapa ketinggian 600-900 mdpl di Pupuan menghasilkan buah lebih manis..."
              />
            </div>
            <div className="space-y-2">
              <FieldLabel>Foto Sampul (opsional)</FieldLabel>
              <Input
                value={aCoverUrl}
                onChange={(e) => setACoverUrl(e.target.value)}
                placeholder="/uploads/..."
              />
              <ImageUploader
                label="Upload Cover"
                onUploaded={(url) => setACoverUrl(url)}
              />
            </div>
            <div>
              <FieldLabel>Isi Artikel</FieldLabel>
              <Textarea
                required
                rows={6}
                value={aContent}
                onChange={(e) => setAContent(e.target.value)}
                placeholder="Tulis artikel blog atau tips penyimpanan segar..."
              />
            </div>
            <Button type="submit" disabled={isPending} className="w-full">
              <Plus className="w-4 h-4" />
              Terbitkan Artikel
            </Button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {articles.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#bfd4c3] bg-white p-8 text-center text-sm text-[#4b6b56]">
                Belum ada artikel blog.
              </div>
            ) : (
              articles.map((art) => (
                <div
                  key={art.id}
                  className="rounded-xl border border-[#c9dccd] bg-white p-4 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge tone={art.isPublished ? "success" : "neutral"}>
                        {art.isPublished ? "Terbit" : "Draft"}
                      </Badge>
                      <span className="text-[11px] text-[#4b6b56]">
                        {formatDateId(art.createdAt)}
                      </span>
                    </div>
                    <h3 className="font-semibold text-sm">{art.title}</h3>
                    {art.excerpt && (
                      <p className="text-xs text-[#3f5f4b]">{art.excerpt}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isPending}
                      onClick={() =>
                        runAction(
                          () => toggleArticlePublishAction(art.id, art.isPublished),
                          "Status publikasi artikel diperbarui.",
                        )
                      }
                    >
                      {art.isPublished ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={isPending}
                      onClick={() =>
                        runAction(
                          () => deleteArticleAction(art.id),
                          "Artikel dihapus.",
                        )
                      }
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
