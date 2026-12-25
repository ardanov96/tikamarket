# Roadmap Pengembangan E-Commerce `tika-farms`

Platform e-commerce hasil perkebunan **Pupuan, Bali** (*perishable / produk segar & olahan*) dengan arsitektur **Modular Monolith** (Storefront + CMS + OMS dalam satu aplikasi Next.js), siap di-deploy ke **Hostinger Web Hosting (Node.js App + MySQL)** sebagai subdomain dari website utama.

---

## 1. Keputusan Arsitektur & Ruang Lingkup

| Aspek | Pilihan Final | Catatan Implementasi |
| :--- | :--- | :--- |
| **Target Pasar** | Domestik (Bali & Nasional) | Fokus **IDR saja**, Bahasa Indonesia (`id`). |
| **Arsitektur App** | Modular Monolith (Single Next.js App) | Storefront + CMS + OMS dalam satu repo & satu database MySQL. |
| **Hosting & DB** | **Hostinger Full (Opsi B)** | Subdomain Node.js Web App + **MySQL bawaan Hostinger** (`drizzle-orm/mysql2`). |
| **Pengiriman Dalam Bali** | **GoSend / GrabExpress** (Instant & Same-Day) | Map pin-picker (Leaflet/OSM), validasi jarak & jam *cutoff* pickup dari Pupuan/hub Denpasar. |
| **Pengiriman Luar Kota** | **Paxel** (Same-Day / Next-Day / Chiller-Frozen) | Integrasi **Biteship API** (jalur cepat tanpa menunggu persetujuan B2B Paxel langsung). |
| **Sinkronisasi Paxel Market** | Channel `paxel_market` (Semi-Auto + Unified Stock) | Catat/import order Paxel Market di dashboard CMS → stok pusat & website terpotong otomatis. |
| **Pembayaran** | **Midtrans Snap / Xendit** | QRIS, Virtual Account, E-Wallet dengan webhook idempoten & auto-release stok. |

---

## 2. Tech Stack

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript (Node.js runtime standar, tanpa adapter Cloudflare)
- **Styling & UI:** Tailwind CSS v4 + Radix UI + Lucide Icons + Recharts
- **Database & ORM:** MySQL (Hostinger) + `mysql2` + Drizzle ORM (`drizzle-orm/mysql2`)
- **Auth:** BetterAuth (Admin/Staff CMS + Customer opsional, tetap mendukung *guest checkout*)
- **State Cart:** Zustand (`localStorage` persist)
- **Shipping Provider:** `ShippingProvider` interface → `BiteshipProvider` (GoSend, GrabExpress, **Paxel**) + `StaticFallbackProvider` (dev/fallback)
- **Media Storage:** Abstraksi upload (Local Disk `public/uploads` bawaan Hostinger / opsi S3-compatible)
- **Cron Jobs:** Endpoint `/api/cron/*` dipanggil via **Hostinger hPanel Cron Jobs** (`curl` dengan `CRON_SECRET`)

---

## 3. Rencana Pengembangan Per Fase

### Fase 0 — Fondasi Monolith & Skema MySQL Hostinger *(Aktif)*
- [x] Setup Next.js 15, TypeScript, Tailwind CSS v4, ESLint, `pnpm`.
- [x] Setup Drizzle ORM (`mysql2`) + `drizzle.config.ts` (`dialect: "mysql"`) + `.env.example`.
- [x] Desain skema MySQL terpadu (`src/db/schema/`):
  - `auth.ts`: `users` (`admin`, `staff`, `customer`), `sessions`, `accounts`, `verifications`.
  - `cms.ts`: `cms_pages`, `cms_banners`, `cms_articles` (cerita kebun Pupuan, edukasi kesegaran).
  - `products.ts`: `products`, `product_variants`, `product_images`, `inventory_batches` (*perishable* FEFO: `harvestDate`, `expiryDate`, `storageType`, `requiresColdPackaging`).
  - `orders.ts`: `orders`, `order_items`, `order_status_history`, `payment_transactions`.
  - `channels.ts`: `channels`, `channel_products`, `channel_product_variants`, `sync_jobs`, `webhook_logs`, `messages`, `templates`, `auto_reply_rules`.
- [x] Setup BetterAuth (`mysql` provider), abstraksi media upload, dan halaman dasar Storefront + Admin CMS.

### Fase 1 — Dashboard CMS & Master Produk *Perishable* (PIM) *(Selesai)*
- [x] **CMS Konten:** CRUD Banner/Hero promo panen, Halaman Profil Kebun Pupuan, FAQ Pengiriman Dingin, dan Artikel/Blog.
- [x] **PIM & Batch Panen:**
  - CRUD produk, varian (kemasan 250g/500g/1kg/box), multi-foto, dan status (`draft`/`active`/`archived`).
  - Pengaturan *perishable*: `shelfLifeDays`, `storageType` (`ambient` | `chiller` | `frozen`), `requiresColdPackaging`, `packagingWeightGrams`, dan kurir yang diizinkan.
  - Manajemen **Batch Panen (`inventory_batches`)**: input stok per tanggal panen & tanggal kedaluwarsa, dengan pengurangan otomatis **FEFO** (*First Expired, First Out*).

### Fase 2 — Storefront Publik & Keranjang Cerdas *Perishable* *(Selesai)*
- [x] **Storefront Tika Farms:** Landing page (Hero dari CMS, produk panen segar unggulan, cerita petani Pupuan, jaminan kirim dingin).
- [x] **Katalog & Detail Produk (`/produk`, `/produk/[slug]`):** Filter kategori/jenis simpan, info umur simpan & estimasi panen, pemilih varian dinamis.
- [x] **Cart Drawer & Validasi (`/api/cart/validate`):** Hitung total berat produk + tambahan berat kemasan dingin (*thermal box / ice gel*) otomatis bila ada item *chiller/frozen*.

### Fase 3 — Checkout Domestik, Biteship (GoSend/Grab + Paxel) & Pembayaran *(Selesai)*
- [x] **ShippingProvider (`src/lib/shipping/`):**
  - `BiteshipProvider`: integrasi cek ongkir, booking pickup, cetak resi/AWB, dan tracking webhook.
  - **Dalam Bali (`local_instant`):** Map Pin-Picker (Leaflet + OpenStreetMap) untuk GoSend/GrabExpress, validasi jarak & jam *cutoff* pickup.
  - **Luar Kota (`domestic_perishable`):** Filter otomatis layanan kurir yang memenuhi batas umur simpan (prioritas **Paxel Same-Day / Next-Day / Frozen**).
- [x] **Payment Gateway & Stock Reservation:**
  - Integrasi Midtrans Snap / Xendit (QRIS, VA, E-Wallet).
  - *Stock reservation* saat checkout (`45` menit), webhook pembayaran idempoten, pemotongan batch FEFO dalam transaksi MySQL atomik.
  - Cron `/api/cron/expire-orders` untuk membatalkan pesanan unpaid dan mengembalikan stok segar.
- [x] **Lacak Pesanan (`/lacak`):** Tracking status pesanan + status resi Paxel/GoSend.

### Fase 4 — OMS Ala `olstore-management` & Sinkronisasi Paxel Market *(Selesai)*
- [x] **Dashboard OMS (`/admin/orders`):** Kelola semua order, cetak *packing slip* (tampilkan batch panen & instruksi *ice gel*), booking pickup kurir 1-klik, riwayat status.
- [x] **Sinkronisasi Paxel Market (`paxel_market`):**
  - Channel adapter `paxel_market` di `/admin/channels`.
  - Form catat / import cepat order dari aplikasi Paxel Merchant → otomatis potong stok pusat & update alokasi stok website/channel lain.
  - Pengaturan *buffer/safety stock* khusus produk segar.
- [x] **Notifikasi WhatsApp:** Pengiriman notifikasi WhatsApp Business Cloud API saat status order berubah (`packed`/`shipped`/`delivered`).

### Fase 5 — Analytics, Laporan Waste/Spoilage & Hardening Hostinger *(Selesai)*
- [x] Dashboard omzet 7/30 hari, breakdown per channel, *best-sellers*, dan **monitoring batch mendekati/melewati kedaluwarsa** (`/admin/analytics`).
- [x] SEO (`sitemap.ts`, `robots.ts`, `generateMetadata`), *rate limiting* API publik, dan panduan deploy subdomain Hostinger Node.js Web App + MySQL (`README.md`).
