# Tika Fresh — E-Commerce Perkebunan Segar Pupuan, Bali

Platform e-commerce **Modular Monolith** (Storefront Publik + CMS Konten + Order & Inventory Management System) untuk hasil perkebunan segar (*perishable*) dari Pupuan, Bali. Dirancang khusus untuk di-deploy ke **Hostinger (Node.js Web App + MySQL)** sebagai subdomain dari website utama.

## Fitur Utama

- **Storefront & CMS Terpadu (`/`, `/produk`, `/info/[slug]`, `/artikel/[slug]`, `/admin/cms`)**: Hero banner, halaman statis, dan artikel kebun dikelola langsung dari dashboard CMS.
- **Manajemen Stok *Perishable* FEFO (`/admin/products`)**: Setiap produk mendukung `storageType` (`chiller`, `frozen`, `ambient`), `shelfLifeDays`, berat kemasan dingin (`thermal bag + ice gel`), serta batch panen (`harvestDate`, `expiryDate`) dengan pengurangan stok otomatis **FEFO** (*First Expired, First Out*).
- **Checkout Bali Instant & Paxel Nasional (`/checkout`)**:
  - **Dalam Bali:** Map Pin-Picker (Leaflet + OpenStreetMap), validasi jarak, jam *cutoff* 12:00 WITA, dan GoSend / GrabExpress via Biteship.
  - **Luar Kota (Nasional):** Paxel Same-Day / Next-Day / Frozen-Chiller via Biteship dengan penambahan otomatis berat & biaya kemasan dingin.
- **Payment Gateway & Stock Reservation (`/api/checkout`, `/api/webhooks/payment`, `/api/cron/expire-orders`)**:
  - Mendukung **Midtrans Snap** & **Xendit Invoice** (plus mode `dev_mock` untuk pengujian lokal).
  - Stok batch di-reserve 45 menit saat checkout; jika pembayaran gagal/kedaluwarsa, cron mengembalikan stok batch otomatis.
- **OMS & Sinkronisasi Paxel Market (`/admin/orders`, `/admin/channels`)**:
  - Booking pickup Biteship/Paxel 1-klik, cetak *packing slip*, update status/resi + notifikasi WhatsApp.
  - Modul `paxel_market` untuk mencatat/import CSV order dari aplikasi Paxel Merchant dan menghitung kuota aman (`Stok Pusat - Safety Buffer`).
- **Analitik & Monitoring Spoilage (`/admin/analytics`)**: Omzet 7/30 hari, breakdown channel, produk terlaris, dan daftar batch kritis mendekati/melewati kedaluwarsa.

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
   Buka `http://localhost:3000` (Storefront) atau `http://localhost:3000/register` untuk membuat akun admin pertama.

---

## Panduan Deploy ke Subdomain Hostinger (Opsi B: Node.js + MySQL)

### 1. Buat Database MySQL di hPanel Hostinger
1. Masuk ke **hPanel Hostinger** → **Databases** → **Management**.
2. Buat database MySQL baru (mis. `u123456_tikafresh`), user, dan password.
3. Susun connection string:
   ```text
   mysql://<DB_USER>:<DB_PASSWORD>@localhost:3306/<DB_NAME>
   ```

### 2. Buat Subdomain & Node.js Web App
1. Di **Domains → Subdomains**, buat subdomain (mis. `shop.domainanda.com`).
2. Di **Websites / Node.js Web App** (paket Business/Cloud Hosting), pilih subdomain tersebut dan hubungkan ke repository GitHub project ini (atau upload arsip ZIP).
3. Atur konfigurasi aplikasi:
   - **Node.js Version:** `22.x`
   - **Build Command:** `pnpm install && pnpm build`
   - **Start Command:** `pnpm start`

### 3. Isi Environment Variables di Panel Hostinger
Minimal isi variabel berikut (lihat `.env.example` untuk daftar lengkap):
- `DATABASE_URL` = connection string MySQL Hostinger
- `BETTER_AUTH_SECRET` = random 32+ karakter
- `BETTER_AUTH_URL` = `https://shop.domainanda.com`
- `NEXT_PUBLIC_APP_URL` = `https://shop.domainanda.com`
- `CRON_SECRET` = random 16+ karakter
- `BITESHIP_API_KEY` = API key production Biteship
- `PAYMENT_PROVIDER` = `midtrans` atau `xendit` + key masing-masing

### 4. Jalankan Migrasi Database & Buat Admin Pertama
Melalui **SSH Access** di Hostinger (atau Terminal lokal jika remote MySQL dibuka):
```bash
pnpm db:migrate
pnpm db:seed   # opsional: mengisi produk contoh Pupuan & halaman CMS awal
```
Kemudian buka `https://shop.domainanda.com/register` untuk mendaftarkan akun pertama (otomatis menjadi `admin`).

### 5. Aktifkan Cron Job Auto-Release Stok Perishable
Di **hPanel → Advanced → Cron Jobs**, tambahkan jadwal setiap **10 menit** (`*/10 * * * *`):
```bash
curl -sS -H "Authorization: Bearer <CRON_SECRET>" https://shop.domainanda.com/api/cron/expire-orders > /dev/null
```

### 6. Daftarkan Webhook URL
- **Midtrans / Xendit Payment Notification URL:** `https://shop.domainanda.com/api/webhooks/payment`
- **Biteship Tracking Webhook URL:** `https://shop.domainanda.com/api/webhooks/biteship?token=<BITESHIP_WEBHOOK_SECRET>`
- **Cek Kesehatan Aplikasi:** `https://shop.domainanda.com/api/health`

---

## Quality Checks

```bash
pnpm typecheck
pnpm lint
pnpm build
```
