# Analisis Struktur Repository dan Teknologi Aplikasi E-Commerce Maranatha

## A. Analisis Struktur Repository

Repository ini menggunakan konsep **monorepo** (dikelola dengan Bun workspaces), di mana kode frontend, backend, dan tipe data bersama berada dalam satu repository.

```text
maranatha-eshop-test-p2/
├── .github/workflows/        # Konfigurasi CI/CD GitHub Actions
├── apps/
│   ├── api/                  # Aplikasi Backend (Hono REST API)
│   └── web/                  # Aplikasi Frontend (SvelteKit Storefront & Admin)
├── packages/
│   └── shared/               # Skema validasi & tipe TypeScript bersama
├── docs/                     # Dokumentasi proyek, desain, dan panduan testing
├── scripts/                  # Script smoke test E2E (smoke.sh)
├── .env.example              # Template variabel environment
├── docker-compose.yml        # Konfigurasi container Docker (MySQL, MinIO, deploy)
├── package.json              # Konfigurasi workspace & script utama di root
├── tsconfig.base.json        # Konfigurasi dasar TypeScript
├── README.md                 # Panduan singkat menjalankan proyek
├── TASK_FOR_YOU.md           # Instruksi tugas praktikum (testing, CI/CD, docs)
└── AGENTS.md                 # Panduan arsitektur & konvensi repository
```

### 1. Struktur Direktori Frontend (`apps/web/`)
Direktori `apps/web/` berisi aplikasi web toko online (storefront) dan halaman admin berbasis SvelteKit:

* **`apps/web/src/routes/`** — Berisi halaman-halaman aplikasi dengan sistem *file-based routing*:
  * `+layout.svelte` & `+error.svelte`: kerangka utama (navbar, badge cart, status login) dan halaman error.
  * `+page.svelte` & `+page.server.ts`: halaman Home (SSR, menampilkan 4 produk unggulan).
  * `products/` (`+page.svelte`, `+page.server.ts`) & `products/[id]/`: daftar semua produk dan detail produk (SSR).
  * `cart/+page.svelte`: halaman keranjang belanja (disimpan di `localStorage`).
  * `checkout/+page.svelte`: form checkout dan ringkasan pesanan.
  * `order/[code]/` (`+page.svelte`, `+page.server.ts`): halaman status pesanan dan instruksi transfer manual (SSR).
  * `login/+page.svelte` & `register/+page.svelte`: halaman autentikasi pembeli (member).
  * `admin/+page.svelte`: halaman login admin dan daftar pesanan `pending` untuk di-*approve* atau *cancel*.
* **`apps/web/src/lib/`** — Modul pembantu frontend:
  * `api.ts`: kumpulan fungsi `fetch` ke endpoint API backend (baik dari SSR maupun browser).
  * `format.ts`: helper untuk memformat angka ke mata uang Rupiah.
  * `components/ProductCard.svelte`: komponen kartu produk yang dipakai ulang di Home dan halaman produk.
  * `stores/cart.svelte.ts` & `stores/member.svelte.ts`: state management berbasis Svelte 5 runes untuk keranjang belanja dan sesi member.
  * `assets/favicon.svg`: ikon aplikasi.
* **`apps/web/src/hooks.server.ts`** — Middleware server SvelteKit yang berfungsi sebagai *reverse proxy* `/api/*` ke backend saat berjalan di mode produksi.
* **`apps/web/src/app.html`, `app.css`, `app.d.ts`, & `static/robots.txt`** — Template HTML utama, styling Tailwind CSS, deklarasi tipe global, dan file statis.
* **`apps/web/e2e/` & `apps/web/playwright.config.ts`** — Konfigurasi dan skenario pengujian E2E frontend menggunakan Playwright (`shop.spec.ts`).
* **`apps/web/vite.config.ts`, `tsconfig.json`, `package.json`, `Dockerfile`** — Konfigurasi Vite + SvelteKit (`adapter-bun` + proxy `/api` saat dev), TypeScript, dependensi web, dan image Docker frontend.

### 2. Struktur Direktori Backend (`apps/api/`)
Direktori `apps/api/` berisi REST API yang menangani logika bisnis, autentikasi, transaksi pesanan, dan akses database:

* **`apps/api/src/index.ts`** — Entry point server API yang menginisialisasi koneksi database (`createDb`), membaca environment (`envFromProcess`), lalu menjalankan aplikasi.
* **`apps/api/src/app.ts`** — Factory `buildApp()` yang menyusun seluruh route di bawah prefix `/api` serta memasang middleware autentikasi admin (`requireAdmin`) untuk route `/api/admin/*`.
* **`apps/api/src/env.ts`** — Pembacaan dan validasi seluruh variabel environment yang wajib ada saat startup.
* **`apps/api/src/seed.ts`** — Script pengisian data awal (8 produk contoh dan 1 akun member demo `demo@maranatha.dev`).
* **`apps/api/src/routes/`** — Kumpulan modul endpoint API berdasarkan fitur:
  * `products.ts`: endpoint publik daftar dan detail produk aktif (`GET /api/products`, `GET /api/products/:id`).
  * `orders.ts`: pembuatan pesanan baru dengan perhitungan harga server-side (`POST /api/orders`) dan pelacakan order (`GET /api/orders/:code`).
  * `member-auth.ts`: register, login, cek profil, dan logout member (`/api/auth/*`).
  * `admin-auth.ts`: login, cek sesi, dan logout admin (`/api/admin/login|logout|me`).
  * `admin-orders.ts`: daftar pesanan admin, detail, approve (dengan pengurangan stok transaksional), dan cancel (`/api/admin/orders/*`).
  * `admin-products.ts`: CRUD produk oleh admin dan generate presigned URL upload gambar (`/api/admin/products/*`, `/api/admin/uploads/presign`).
* **`apps/api/src/lib/`** — Modul logika pendukung:
  * `auth.ts`: token sesi admin (HMAC-SHA256), validasi password (`timingSafeEqual`), cookie helper, dan middleware `requireAdmin`.
  * `member-session.ts`: pembuatan dan pembacaan cookie sesi member.
  * `order-code.ts`: generator kode pesanan unik berformat `ORD-` + 8 karakter (tanpa huruf/angka rancu `I`, `O`, `0`, `1`).
  * `s3.ts`: pembuatan *presigned POST upload* ke S3/MinIO (validasi tipe gambar & batas 5 MB).
* **`apps/api/src/db/` & `apps/api/drizzle/`** — Definisi skema tabel (`schema.ts`), koneksi pool MySQL (`client.ts`), runner migrasi (`migrate.ts`), serta file SQL hasil generate Drizzle (`drizzle/0000_little_alex_power.sql`).
* **`apps/api/tests/`** — Kumpulan file pengujian:
  * `tests/unit/`: 6 file unit test untuk modul murni tanpa DB (`order-code`, `auth`, `member-session`, `s3`, `env`, dan `shared`).
  * `tests/*.test.ts`: 7 file integration test yang menguji endpoint API langsung ke MySQL test (`db`, `products`, `orders`, `member-auth`, `admin-auth`, `admin-orders`, `admin-products`).
  * `tests/setup.ts`: helper untuk migrasi, seed, reset database (`resetToSeed`), dan menutup koneksi pool test.
* **`apps/api/drizzle.config.ts`, `tsconfig.json`, `package.json`, `Dockerfile`** — Konfigurasi Drizzle Kit, TypeScript, script API, dan image Docker backend.

### 3. Struktur Shared Package (`packages/shared/`)
Repository ini memiliki shared package bernama **`shared`** yang dipakai bersama oleh frontend (`apps/web`) dan backend (`apps/api`):

* **`packages/shared/package.json`** — Mendeklarasikan package `shared` dengan entry point langsung ke `./src/index.ts` (tanpa perlu proses build terpisah) serta dependensi `zod`.
* **`packages/shared/src/index.ts`** — Satu-satunya file sumber yang berisi skema validasi Zod dan tipe TypeScript hasil `z.infer`, antara lain `productSchema`, `orderSchema`, `adminOrderSchema`, `createOrderSchema`, `adminProductInputSchema`, serta daftar status order (`ORDER_STATUSES`). Tujuannya agar kontrak data antara API dan UI selalu konsisten.
* **`packages/shared/tsconfig.json`** — Meng-extend konfigurasi TypeScript dari `tsconfig.base.json`.

### 4. Konfigurasi Database
Pengaturan database terpusat di backend dengan rincian berikut:
* **Skema Tabel (`apps/api/src/db/schema.ts`)**: Mendefinisikan 4 tabel utama di MySQL menggunakan Drizzle ORM, yaitu `products`, `members`, `orders` (dengan foreign key opsional ke `members`), dan `order_items` (snapshot nama/harga produk saat checkout, berelasi ke `orders` dan `products`).
* **Koneksi Database (`apps/api/src/db/client.ts`)**: Membuat *connection pool* MySQL lewat `mysql2/promise` dengan opsi `allowPublicKeyRetrieval: true` agar kompatibel dengan autentikasi default MySQL 8 di container Docker lokal.
* **Migrasi & Seeding (`apps/api/drizzle.config.ts`, `apps/api/src/db/migrate.ts`, `apps/api/src/seed.ts`)**: `drizzle.config.ts` mengatur dialek `"mysql"`, lokasi skema, dan output folder `./drizzle`. Migrasi dijalankan lewat `bun run db:migrate`, sedangkan pengisian data awal lewat `bun run db:seed`.
* **Database Khusus Testing (`apps/api/tests/setup.ts`)**: Menggunakan URL terpisah `mysql://root:root@localhost:3308/maranatha_test` (port `3308`) sehingga pengujian integration tidak mengganggu data development di port `3306`.

### 5. File Konfigurasi Environment
* **`.env.example`**: File template berisi seluruh daftar variabel environment yang dibutuhkan aplikasi, seperti `API_PORT`, `DATABASE_URL`, `DATABASE_URL_TEST`, kredensial admin (`ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`), info transfer & ongkir (`SHIPPING_FLAT_FEE`, `BANK_*`), konfigurasi S3/MinIO (`S3_*`), dan `API_INTERNAL_URL` untuk komunikasi SSR web ke API.
* **`.env`**: File environment lokal hasil salinan dari `.env.example` (diabaikan oleh Git melalui `.gitignore` agar kredensial lokal tidak ikut ter-upload).
* **`apps/api/src/env.ts`**: Modul yang memvalidasi keberadaan variabel environment wajib dari `process.env` saat aplikasi API dijalankan.
* **`apps/api/package.json`**: Script `dev`, `db:migrate`, dan `db:seed` diarahkan membaca `../../.env` dengan flag `--env-file=../../.env`.

### 6. File Konfigurasi Docker
* **`docker-compose.yml`**: Mengatur seluruh service container proyek:
  * `mysql`: database MySQL 8 untuk development pada port `3306` dengan volume persisten `mysql_data`.
  * `mysql-test`: database MySQL 8 khusus untuk menjalankan integration test pada port `3308`.
  * `minio` & `minio-init` (profile `dev`): layanan object storage lokal pengganti AWS S3 di port `9000`/`9001` sekaligus inisialisasi bucket `maranatha`.
  * `api`, `web`, dan `migrate-seed` (profile `deploy`): konfigurasi opsional untuk menjalankan seluruh aplikasi dalam mode produksi di Docker (`web` di `:3002`, `api` di `:8788`).
* **`apps/api/Dockerfile` & `apps/web/Dockerfile`**: Resep build image Docker berbasis `oven/bun:1`. Keduanya menyalin `package.json` dan `bun.lock` terlebih dahulu agar instalasi dependensi (`bun install --frozen-lockfile`) bisa memanfaatkan cache layer Docker, baru menyalin source code dan menjalankan server/build produksi.

### 7. File Dokumentasi dan Instruksi Pengerjaan
* **`README.md`**: Dokumentasi utama proyek yang menjelaskan gambaran singkat stack, prasyarat, 5 langkah instalasi dan menjalankan aplikasi, akun demo, alur belanja, serta cara menjalankan test.
* **`TASK_FOR_YOU.md`**: Berisi daftar tugas praktikum yang harus dikerjakan mahasiswa (melengkapi unit test, integration test, E2E Playwright, pipeline CI/CD GitHub Actions, dokumentasi testing, serta format pengumpulan).
* **`AGENTS.md`**: Dokumen panduan teknis yang merangkum arsitektur proyek, aturan penulisan kode (Svelte 5 runes, dependency injection di Hono, konvensi error), daftar direktori penting, dan cara pengujian.
* **`docs/testing.md`**: Panduan lengkap pengujian yang mencakup peta seluruh file test, cara menjalankan tiap jenis test, contoh penulisan test baru, kontrak kode error API, dan pemecahan masalah umum (*troubleshooting*).
* **`docs/superpowers/specs/` & `docs/superpowers/plans/`**: Berisi dokumen spesifikasi desain (`2026-12-02-toko-online-design.md`) dan rencana implementasi (`2026-12-02-toko-online.md`) saat aplikasi awal dibangun.

---

## B. Analisis Teknologi yang Digunakan

### 1. Teknologi Frontend
* **Svelte 5 & SvelteKit 3**: Framework utama frontend untuk membangun antarmuka pengguna yang reaktif. Svelte 5 dipakai dalam mode *runes* (`$state`, `$derived`, `$props`, `$effect`), sedangkan SvelteKit mengatur *routing* halaman, Server-Side Rendering (SSR) pada halaman produk dan status pesanan, serta reverse proxy `/api/*` di `hooks.server.ts`. Menggunakan `@sveltejs/adapter-bun` agar hasil build SvelteKit dapat dijalankan langsung di runtime Bun.
* **Tailwind CSS v4 (`@tailwindcss/vite`)**: Framework CSS berbasis *utility classes* untuk menata tampilan halaman toko, form checkout, dan dashboard admin secara cepat dan konsisten.
* **Vite 8**: *Build tool* dan *dev server* untuk frontend yang mendukung *Hot Module Replacement* (HMR) dan meneruskan request `/api` dari browser ke server backend (`localhost:8787`) selama development.
* **TypeScript & `svelte-check`**: Memberikan pengecekan tipe statis pada file `.ts` dan komponen `.svelte`.
* **Playwright (`@playwright/test`)**: Framework pengujian *End-to-End* (E2E) yang mengotomatiskan browser Chromium untuk menyimulasikan interaksi nyata pengguna (buka halaman, tambah keranjang, checkout, approve admin, register/login).

### 2. Teknologi Backend
* **Hono (`hono` v4)**: Web framework ringan dan cepat untuk membangun REST API. Digunakan untuk mendefinisikan route publik/admin, parsing JSON request, pengelolaan HTTP-only cookie (`hono/cookie`), dan middleware otorisasi admin (`requireAdmin`).
* **Zod (`zod` v4)**: Library validasi skema data (berada di package `shared`) untuk memvalidasi input JSON pada endpoint (seperti `createOrderSchema` dan `adminProductInputSchema`) sekaligus menghasilkan tipe TypeScript.
* **AWS SDK for S3 (`@aws-sdk/client-s3`, `@aws-sdk/s3-presigned-post`)**: Library untuk menghasilkan *presigned POST* URL dan policy upload (batas ukuran 5 MB, tipe file gambar) agar browser dapat mengunggah gambar produk langsung ke S3/MinIO.
* **Crypto (`timingSafeEqual`, `createHmac`) & `Bun.password`**: Digunakan untuk keamanan autentikasi—membandingkan password admin secara aman terhadap *timing attack*, menandatangani token sesi berbasis HMAC-SHA256, serta melakukan hashing & verifikasi password member.
* **`bun:test` & TypeScript**: `bun:test` digunakan sebagai *test runner* bawaan untuk menjalankan unit test maupun integration test API, sementara `tsc --noEmit` dipakai untuk memeriksa kesalahan tipe di backend.

### 3. Database yang Digunakan
* **MySQL 8**: Sistem manajemen basis data relasional (RDBMS) utama untuk menyimpan data produk (`products`), anggota/pembeli (`members`), pesanan (`orders`), dan detail item pesanan (`order_items`). Dalam proyek ini disiapkan dua database terpisah:
  * Database **development** (`maranatha` di port `3306`) untuk aplikasi utama dan E2E test.
  * Database **testing** (`maranatha_test` di port `3308`) agar integration test berjalan pada database nyata tanpa merusak data development.
* **MinIO** *(opsional, profile `dev`)*: Object storage yang kompatibel dengan protokol Amazon S3 untuk menyimpan file gambar produk di lingkungan lokal.

### 4. ORM atau Library untuk Mengakses Database
* **Drizzle ORM (`drizzle-orm/mysql2`)**: ORM berbasis TypeScript yang ringan dan *type-safe* untuk menjalankan query SQL (`select`, `insert`, `update`), transaksi atomik dengan *row-level locking* (`db.transaction` + `SELECT ... FOR UPDATE` saat admin menyetujui order), serta mengeksekusi file migrasi database secara programatik.
* **Drizzle Kit (`drizzle-kit`)**: Tool pendukung Drizzle ORM untuk mengelola dan men-generate skema migrasi SQL dari `schema.ts`.
* **`mysql2` (`mysql2/promise`)**: Driver MySQL native untuk JavaScript/TypeScript yang menyediakan *connection pool* berbasis Promise; dipakai sebagai penghubung di balik Drizzle ORM maupun untuk query SQL langsung di file integration test.

### 5. Runtime dan Package Manager
* **Bun (`>= 1.1`)**: Digunakan sekaligus sebagai **JavaScript/TypeScript runtime** dan **package manager**:
  * **Sebagai Runtime**: Menjalankan file TypeScript backend secara langsung tanpa tahap kompilasi manual (`bun run src/index.ts`), menjalankan SSR SvelteKit produksi lewat `@sveltejs/adapter-bun`, serta menyediakan *test runner* terintegrasi (`bun test`).
  * **Sebagai Package Manager**: Mengelola seluruh dependensi monorepo (`apps/*` dan `packages/*`) dalam satu `bun.lock`, menjalankan skrip lintas workspace dengan `--filter`, dan mendukung instalasi cepat serta deterministik (`bun install --frozen-lockfile`) di Docker maupun CI.

### 6. Docker dan Fungsinya dalam Proyek
**Docker** dan **Docker Compose** berfungsi sebagai platform kontainerisasi untuk menyamakan lingkungan kerja di berbagai sistem operasi (Windows, macOS, Linux) serta mempermudah deployment:
1. **Menyediakan Database Terisolasi**: Mahasiswa tidak perlu menginstal MySQL secara manual di laptop; cukup menjalankan container `mysql` (`:3306`) dan `mysql-test` (`:3308`) lewat `docker compose up -d`.
2. **Menyediakan Object Storage Lokal**: Container `minio` dan `minio-init` menyiapkan layanan penyimpanan gambar mirip S3 untuk pengembangan fitur upload produk.
3. **Mendukung Deployment Produksi (Opsional)**: Melalui `apps/api/Dockerfile`, `apps/web/Dockerfile`, dan profile `deploy` di `docker-compose.yml`, seluruh aplikasi (backend, frontend, database, serta inisialisasi migrasi & seed) dapat di-build dan dijalankan sebagai layanan terpadu.

---

> **Catatan Tambahan (Otomasi Pengujian / CI):**  
> Selain tools di atas, repository juga dilengkapi workflow **GitHub Actions** (`.github/workflows/ci.yml`) untuk menjalankan pemeriksaan tipe (`tsc --noEmit` & `svelte-check`), seluruh unit/integration test API, serta E2E test Playwright secara otomatis setiap kali ada `push` ke branch `main` atau `pull_request`.