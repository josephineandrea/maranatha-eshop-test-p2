# Dokumen Testing

Dokumen ini menjelaskan peta test, cara menjalankan, konvensi penulisan test baru, list error API, dan pemecahan masalah umum di proyek **Toko Maranatha**.

Proyek ini mengikuti **piramida testing**:
1. **Unit test** (`apps/api/tests/unit/`) — cepat, terisolasi penuh, tanpa database/jaringan.
2. **Integration test** (`apps/api/tests/`) — menguji endpoint API lewat `buildApp(...).request(...)` terhadap MySQL nyata (`mysql-test` di port `3308`).
3. **E2E test** (`apps/web/e2e/`) — menguji alur pengguna di browser nyata lewat Playwright terhadap frontend SvelteKit + backend API + MySQL dev (`:3306`).

---

## 1. Peta Test

| File Test | Apa yang Diuji | Jenis | Kebutuhan |
|---|---|---|---|
| `apps/api/tests/unit/order-code.test.ts` | `generateOrderCode()`: format `ORD-` + 8 karakter, tanpa `I/O/0/1` | Unit | Tidak perlu DB/jaringan |
| `apps/api/tests/unit/auth.test.ts` | `adminToken()` dan `adminPasswordMatches()` (termasuk beda panjang) | Unit | Tidak perlu DB/jaringan |
| `apps/api/tests/unit/member-session.test.ts` | `memberToken()` dan `memberIdFromCookie()` via Hono in-memory | Unit | Tidak perlu DB/jaringan |
| `apps/api/tests/unit/s3.test.ts` | `createS3Presigner()`: tolak non-gambar (`INVALID_CONTENT_TYPE`) & format key `products/<uuid>-<nama>` | Unit | Tidak perlu DB/jaringan |
| `apps/api/tests/unit/env.test.ts` | `envFromProcess()`: env lengkap valid, default opsional, error `env <KEY> is required` | Unit | Tidak perlu DB/jaringan |
| `apps/api/tests/unit/shared.test.ts` | `createOrderSchema`: validasi email, `qty` (1–99), `shippingAddress` (≥ 10), strip field harga | Unit | Tidak perlu DB/jaringan |
| `apps/api/tests/db.test.ts` | Skema tabel, 8 produk seed aktif, idempotensi seed, unique `orders.code`, member demo | Integration | `mysql-test` (`:3308`) |
| `apps/api/tests/products.test.ts` | `GET /health`, `GET /api/products`, `GET /api/products/:id` (404 jika tidak ada/inaktif) | Integration | `mysql-test` (`:3308`) |
| `apps/api/tests/orders.test.ts` | `POST /api/orders` & `GET /api/orders/:code` (hitung total server-side, guest vs member, retry `ER_DUP_ENTRY`, edge `qty` 99/100 & `productId <= 0`, ISO string `createdAt`/`paidAt`) | Integration | `mysql-test` (`:3308`) |
| `apps/api/tests/member-auth.test.ts` | Register, login, `/api/auth/me`, logout, `EMAIL_TAKEN`, validasi password | Integration | `mysql-test` (`:3308`) |
| `apps/api/tests/admin-auth.test.ts` | Login admin, `/api/admin/me`, logout, cookie `HttpOnly` + `SameSite=Lax`, tolak secret beda | Integration | `mysql-test` (`:3308`) |
| `apps/api/tests/admin-orders.test.ts` | Auth guard admin orders, list + filter status (termasuk PII), approve (`paid` + kurang stok transaksi), cancel | Integration | `mysql-test` (`:3308`) |
| `apps/api/tests/admin-products.test.ts` | Auth guard, CRUD produk admin, update tampil di publik, arsip hilang dari publik, `POST /api/admin/uploads/presign` | Integration | `mysql-test` (`:3308`) |
| `apps/web/e2e/shop.spec.ts` | Alur E2E UI: SSR Home & `/products`, cart + `localStorage` reload, checkout → `/order/:code` (`pending`) → admin approve → `paid`, register → logout → login → logout | E2E | `mysql` (`:3306`) ter-seed + `bun run dev` (`api` & `web`) |

> Catatan: `apps/api/tests/setup.ts` adalah helper setup/reset/teardown DB test (`setupTestDb`, `getTestPool`, `resetToSeed`, `teardownTestDb`), bukan file test.

---

## 2. Prasyarat & Variabel Environment

1. **Docker** menyala untuk menjalankan container MySQL:
   * `mysql` (port `3306`, DB `maranatha`) — dipakai aplikasi dev (`bun run dev`) dan test E2E Playwright.
   * `mysql-test` (port `3308`, DB `maranatha_test`) — dipakai integration test API.
2. **File `.env`** di root repo (salin dari `.env.example`) diperlukan saat menjalankan aplikasi dev / migrasi / seed / E2E.
3. **Variabel env penting terkait test**:
   * `DATABASE_URL` (default dev: `mysql://root:root@localhost:3306/maranatha`)
   * `DATABASE_URL_TEST` di `.env.example` bernilai `mysql://root:root@localhost:3308/maranatha_test`. Saat ini `apps/api/tests/setup.ts` memakai konstanta `TEST_URL = "mysql://root:root@localhost:3308/maranatha_test"` dan menimpanya ke `process.env.DATABASE_URL` selama proses test berjalan.
   * `ADMIN_PASSWORD` (default `.env.example`: `admin123`) dipakai saat skenario login admin di Playwright (`apps/web/e2e/shop.spec.ts`).

---

## 3. Cara Menjalankan Test

### A. Unit Test saja (paling cepat, tanpa Docker)
```bash
cd apps/api
bun test tests/unit
```

### B. Semua Test API (Unit + Integration)
Nyalakan MySQL test terlebih dahulu, lalu jalankan **dari dalam folder `apps/api`**:
```bash
docker compose up -d mysql-test
cd apps/api
bun test
```

Untuk menjalankan **1 file test** atau filter nama test tertentu:
```bash
cd apps/api
bun test tests/orders.test.ts
bun test -t "retries order code"
```

### C. E2E Test Web (Playwright)
Pastikan DB dev sudah menyala, ter-migrasi, dan ter-seed (browser Playwright juga sudah ter-install lewat `bunx playwright install`):
```bash
docker compose up -d mysql
bun run db:migrate
bun run db:seed

cd apps/web
bunx playwright test
```

> Catatan Windows (Git Bash): jika perintah `bunx` tidak dikenali (`command not found`), gunakan `bun x playwright test` atau `bun run playwright test`.

Opsi berguna saat debugging Playwright:
```bash
bun run playwright test --headed   # tampilkan jendela browser
bun run playwright test --ui       # buka Playwright UI interaktif
```

### D. Typecheck (API & Web)
Jalankan dari **root repo**:
```bash
bun run typecheck            # tsc --noEmit di apps/api
bun run --filter web check   # svelte-kit sync && svelte-check di apps/web
```
*(Perhatikan posisi `--filter web` di Bun harus diletakkan **sebelum** nama script `check`.)*

---

## 4. Cara Menulis Test Baru

### A. Pola Unit Test (`apps/api/tests/unit/*.test.ts`)
* Uji fungsi murni atau skema Zod tanpa import `tests/setup.ts` atau `src/index.ts`.
* Jangan melakukan koneksi database atau jaringan.

### B. Pola Integration Test API (`apps/api/tests/*.test.ts`)
Gunakan factory `buildApp({ pool, env })` + `app.request(...)` (in-process, tanpa menyalakan server HTTP), `resetToSeed()` untuk isolasi DB, dan forge cookie memakai `adminToken`/`memberToken`. Contoh pola dari `apps/api/tests/admin-auth.test.ts`:

```ts
import { describe, test, expect, beforeAll, afterAll } from "bun:test";
import { setupTestDb, getTestPool, teardownTestDb, resetToSeed } from "./setup";
import { buildApp } from "../src/app";
import { adminToken, ADMIN_COOKIE } from "../src/lib/auth";
import type { Env } from "../src/env";

let pool: ReturnType<typeof getTestPool>;

beforeAll(async () => {
  await setupTestDb();
  pool = getTestPool();
  await resetToSeed();
});

afterAll(async () => {
  await teardownTestDb();
});

const env: Env = {
  adminPassword: "secret-admin",
  adminSessionSecret: "test-secret",
  shippingFlatFee: 15000,
  bankName: "BCA",
  bankAccountNumber: "1234567890",
  bankAccountHolder: "PT Test",
  s3Bucket: "maranatha",
  s3Region: "us-east-1",
  s3PublicBaseUrl: "http://localhost:9000/maranatha",
  awsAccessKeyId: "test",
  awsSecretAccessKey: "test",
};

describe("contoh test admin", () => {
  test("endpoint terproteksi 200 dengan cookie admin valid", async () => {
    const app = buildApp({ pool, env });
    const res = await app.request("/api/admin/me", {
      headers: { cookie: `${ADMIN_COOKIE}=${adminToken(env.adminSessionSecret)}` },
    });
    expect(res.status).toBe(200);
  });
});
```

> Tips TypeScript: jika menulis query SQL langsung di file test memakai `pool.query<...>()`, gabungkan tipe baris dengan `RowDataPacket` dari `"mysql2/promise"` (contoh: `pool.query<(RowDataPacket & { id: number })[]>(...)`) agar `bun run typecheck` lolos.

### C. Pola E2E Test Playwright (`apps/web/e2e/*.spec.ts`)
* Berinteraksi lewat UI (klik, isi label/input, verifikasi teks/URL) — jangan assert state internal store atau panggil DB langsung dari browser.
* Karena halaman SvelteKit merender HTML SSR lebih dulu sebelum client JS selesai *hydrate*, tunggu elemen yang menandakan hydration selesai (link `Login` atau tombol `Logout` di header) sebelum melakukan klik/submit form:

```ts
import { test, expect, type Page } from '@playwright/test';

async function waitForHydration(page: Page) {
  await expect(
    page.getByRole('banner').locator('a[href="/login"], button:has-text("Logout")')
  ).toBeVisible();
}

test('contoh skenario halaman produk', async ({ page }) => {
  await page.goto('/products');
  await waitForHydration(page);
  await page.locator('a[href^="/products/"]').first().click();
  await expect(page.getByRole('button', { name: 'Tambah ke Cart' })).toBeVisible();
});
```

---

## 5. Konvensi Penamaan & Struktur

* **Unit test API**: `apps/api/tests/unit/<nama-modul>.test.ts` (satu file per modul sumber).
* **Integration test API**: `apps/api/tests/<fitur>.test.ts`.
* **E2E test Web**: `apps/web/e2e/<nama-fitur>.spec.ts` (ekstensi `.spec.ts` agar terpisah dari `bun:test`).
* **Typecheck**: tidak mencampur test Playwright ke `bun test` (karena berbeda runner dan direktori).

---

## 6. Error API

Seluruh error API dikembalikan dalam format JSON `{ "error": "CODE" }` (khusus `OUT_OF_STOCK` saat checkout menyertakan properti tambahan `items: [{ productId, available }]`). Assert nilai `body.error` secara persis:

| Kode Error | HTTP Status | Kapan Terjadi |
|---|---|---|
| `VALIDATION` | `400` | Payload JSON tidak valid atau gagal validasi skema Zod / field wajib kosong |
| `PRODUCT_UNAVAILABLE` | `400` | `productId` tidak ditemukan atau produk berstatus nonaktif (`isActive: false`) saat checkout |
| `INVALID_CONTENT_TYPE` | `400` | Upload gambar selain `image/jpeg`, `image/png`, `image/webp` |
| `UNAUTHORIZED` | `401` | Cookie sesi admin/member tidak ada atau token tidak valid |
| `WRONG_PASSWORD` | `401` | Password admin salah saat `POST /api/admin/login` |
| `WRONG_CREDENTIALS` | `401` | Email atau password member salah saat `POST /api/auth/login` |
| `NOT_FOUND` | `404` | Produk atau order dengan id/kode tersebut tidak ditemukan (atau produk inaktif di endpoint publik) |
| `EMAIL_TAKEN` | `409` | Email sudah terdaftar saat `POST /api/auth/register` |
| `OUT_OF_STOCK` | `409` | Stok produk tidak mencukupi saat checkout (`POST /api/orders`) atau saat approve (`POST /api/admin/orders/:id/approve`) |
| `INVALID_STATE` | `409` | Mencoba approve/cancel order yang statusnya bukan `pending` |
| `INTERNAL` | `500` | Gagal membuat order setelah 3 kali percobaan retry kode unik |

---

## 7. Pemecahan Masalah Umum

| Masalah / Error | Penyebab | Solusi |
|---|---|---|
| `ECONNREFUSED` pada port `3308` saat `bun test` | Container `mysql-test` belum menyala atau Docker Desktop mati | Nyalakan Docker Desktop, lalu jalankan `docker compose up -d mysql-test` dan tunggu ~5 detik. |
| `ER_ACCESS_DENIED_ERROR` | Password/user MySQL atau port tertukar dengan MySQL lokal lain di mesin host | Pastikan port `3308` (test) dan `3306` (dev) dipakai oleh container Docker proyek ini, bukan service MySQL bawaan OS. |
| Error migrasi tidak ditemukan (`Can't find meta/_journal.json` / folder `./drizzle`) | Menjalankan `bun test` dari root repo, bukan dari `apps/api` | Selalu masuk ke `apps/api` dulu (`cd apps/api && bun test`), karena `runMigrations()` membaca `./drizzle` relatif dari working directory. |
| Port `3308` atau `3306` bentrok (`address already in use`) | Sudah ada container/service MySQL lain yang memakai port tersebut | Hentikan MySQL lokal / container lain yang memakai port `3306`/`3308`, lalu jalankan ulang `docker compose up -d`. |
| Produk di web tampil kosong (`[]`) saat dev / E2E | Container `mysql` (`:3306`) mati atau belum di-migrate/seed | Jalankan `docker compose up -d mysql && bun run db:migrate && bun run db:seed`. |
| Test `db.test.ts` gagal jumlah produk bukan 8 | File test lain menambah produk sebelum `db.test.ts` berjalan tanpa reset | Pastikan `resetToSeed()` dipanggil di `beforeAll` pada `db.test.ts` dan di test yang mengubah data seed. |
| Playwright klik tombol tapi cart tidak bertambah / form reload ke `/register?` | Playwright klik sebelum client JS SvelteKit selesai *hydrate* di Vite dev server | Panggil helper `waitForHydration(page)` setelah `page.goto(...)` sebelum klik tombol atau submit form. |
| Perintah `bunx` gagal di Git Bash Windows | `bunx` tidak terdaftar di PATH Git Bash | Gunakan `bun x playwright ...` (pakai spasi) atau `bun run playwright ...`. |