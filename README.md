# Tika Farms — E-Commerce Perkebunan Segar Pupuan, Bali

Platform e-commerce **Modular Monolith** (Storefront Publik + CMS Konten + Order & Inventory Management System) untuk hasil perkebunan segar (*perishable*) dari Pupuan, Tabanan, Bali. Dirancang untuk di-deploy ke **Hostinger (Node.js Web App + MySQL)** sebagai subdomain dari website utama.

## Fitur Utama

- **Storefront, Kebun Pupuan & Blog SEO (`/`, `/produk`, `/produk/[slug]`, `/blog`, `/blog/[slug]`, `/info/tentang-pupuan`)**:
  - Video hero homepage, katalog dengan filter kondisi simpan (`Fresh` / `Frozen`), kalender musim panen Pupuan + inquiry pasokan B2B ke WhatsApp resmi, serta 10 artikel edukasi berstruktur lengkap dengan JSON-LD (`GroceryStore`, `Product`, `BlogPosting`, `BreadcrumbList`).
  - **Harga Grosir Bertingkat**: Diskon otomatis berdasarkan kuantitas pembelian yang dihitung konsisten di detail produk, keranjang, dan server checkout.
  - **Restock Alert Musiman**: Pengingat via email/WhatsApp saat stok buah musiman habis, dengan pemicu notifikasi otomatis saat admin menginput batch panen baru.
- **Manajemen Stok *Perishable* FEFO (`/admin/products`)**:
  - Mendukung `storageType` (`chiller`, `frozen`, `ambient`), `shelfLifeDays`, berat kemasan dingin (`thermal bag + ice gel`), tier grosir, serta batch panen (`harvestDate`, `expiryDate`) dengan pengurangan stok **FEFO** (*First Expired, First Out*).
- **Checkout Bali Instant, Paxel Nasional & Voucher (`/checkout`)**:
  - **Dalam Bali:** Map Pin-Picker (Leaflet + OpenStreetMap), validasi jarak, GoSend / GrabExpress via Biteship.
  - **Luar Kota (Nasional):** Paxel Same-Day / Next-Day / Frozen-Chiller via Biteship dengan penambahan otomatis berat & biaya kemasan dingin.
  - **Jadwal Tanggal Kirim & Kuota Harian:** Pemilihan tanggal kirim operasional (Senin–Sabtu) mengikuti jam *cutoff* WITA, tanggal libur kebun, dan kuota order harian (`/admin/settings`).
  - **Kode Voucher Promo (`/admin/vouchers`):** Diskon nominal tetap, persentase dengan batas maksimal, atau subsidi ongkir, dengan pemulihan kuota otomatis bila order gagal/kedaluwarsa.
  - **Opsi Pesan Manual WhatsApp:** Terhubung langsung ke WhatsApp Business owner (`+62 856-4545-4897`).
- **Portal Pembeli (`/akun`), Lacak (`/lacak`), Invoice & Klaim Garansi 6 Jam**:
  - Riwayat pesanan, buku alamat tersimpan (`customer_addresses`) untuk auto-fill & pilihan alamat 1-klik saat checkout, serta fitur **Beli Lagi**.
  - **Invoice Resmi Printable (`/invoice/[orderNumber]`)** dan **Label Pengiriman Thermal `100×150mm` (`/admin/orders/[id]/label`)**.
  - **Klaim Garansi Kesegaran 6 Jam (`/lacak` & `/admin/claims`)**: Unggah foto bukti kerusakan/mencair dan proses keputusan refund/kirim ulang dari panel admin.
  - **Ulasan Pembeli Terverifikasi (`/produk/[slug]` & `/admin/reviews`)**: Rating & ulasan terverifikasi lengkap dengan tag kota tujuan dan kurir.
- **Notifikasi Email Transaksional & Alert Real-Time Owner**:
  - Email otomatis ke pelanggan via SMTP Hostinger (`nodemailer`) atau Resend (`RESEND_API_KEY`) saat pembayaran lunas, resi/status pengiriman berubah, dan hasil review klaim.
  - Alert cepat ke **Telegram Bot** dan/atau **Email Owner** setiap ada order baru lunas, konflik pembayaran telat, klaim garansi 6 jam masuk, dan peringatan batch mendekati kedaluwarsa.
- **OMS, Paxel Market, CRM & Analitik (`/admin/orders`, `/admin/channels`, `/admin/customers`, `/admin/analytics`)**:
  - Booking pickup Biteship/Paxel 1-klik, sinkronisasi stok & order `paxel_market`, direktori CRM pelanggan + Export CSV, analitik omzet 7/30 hari, spoilage batch, ringkasan klaim garansi, serta opsional event GA4 & Meta Pixel.

---

## Setup Lokal

1. **Install dependensi:**
   ```bash
   pnpm install
   ```
2. **Siapkan environment:**
   ```bash
   cp .env.example .env.local
   ```
   Isi `DATABASE_URL` (MySQL lokal atau remote) dan `BETTER_AUTH_SECRET` (`openssl rand -base64 32`).
3. **Jalankan migrasi & seed data Pupuan:**
   ```bash
   pnpm db:migrate
   pnpm db:seed
   ```
4. **Jalankan server development:**
   ```bash
   pnpm dev
   ```
   Buka `http://localhost:3000` (Storefront), `http://localhost:3000/akun` (Akun Pembeli), atau `http://localhost:3000/register` untuk membuat akun pertama (otomatis menjadi `admin`).

---

## Panduan Deploy ke Subdomain Hostinger (Opsi B: Node.js + MySQL)

### 1. Buat Database MySQL di hPanel Hostinger
1. Masuk ke **hPanel Hostinger** → **Databases** → **Management**.
2. Buat database MySQL baru (mis. `u123456_tikafarms`), user, dan password.
3. Susun connection string:
   ```text
   mysql://<DB_USER>:<DB_PASSWORD>@localhost:3306/<DB_NAME>
   ```

### 2. Buat Subdomain & Node.js Web App
1. Di **Domains → Subdomains**, buat subdomain (mis. `shop.domainanda.com`).
2. Di **Websites / Node.js Web App** (paket Business/Cloud Hosting), hubungkan repository GitHub ini.
3. Atur konfigurasi aplikasi:
   - **Node.js Version:** `22.x`
   - **Build Command:** `pnpm install && pnpm build`
   - **Start Command:** `pnpm start`

### 3. Isi Environment Variables di Panel Hostinger
Lihat `.env.example` untuk daftar lengkap, termasuk:
- Inti: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `CRON_SECRET`
- Kurir & Pembayaran: `BITESHIP_API_KEY`, `BITESHIP_WEBHOOK_SECRET`, `PAYMENT_PROVIDER`, key Midtrans/Xendit
- Notifikasi & Alert: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (atau `RESEND_API_KEY`), serta `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `OWNER_ALERT_EMAIL`
- Pemasaran (opsional): `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_META_PIXEL_ID`

### 4. Jalankan Migrasi Database & Seed Awal
```bash
pnpm db:migrate
pnpm db:seed   # opsional: 10 produk Pupuan, 10 blog SEO, 2 voucher promo
```

### 5. Aktifkan Cron Job & Webhook URL
- **Cron hPanel (setiap 10 menit `*/10 * * * *`):**
  ```bash
  curl -sS -H "Authorization: Bearer <CRON_SECRET>" https://shop.domainanda.com/api/cron/expire-orders > /dev/null
  ```
- **Midtrans / Xendit Notification URL:** `https://shop.domainanda.com/api/webhooks/payment`
- **Biteship Webhook URL:** `https://shop.domainanda.com/api/webhooks/biteship?token=<BITESHIP_WEBHOOK_SECRET>`
- **Healthcheck URL:** `https://shop.domainanda.com/api/health`

---

## Quality Checks

```bash
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```
