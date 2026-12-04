import { test, expect, type Page } from '@playwright/test';

const PASSWORD_ADMIN = process.env.ADMIN_PASSWORD ?? 'admin123';

async function tungguHalamanSiap(page: Page) {
	await expect(
		page.getByRole('banner').locator('a[href="/login"], button:has-text("Logout")')
	).toBeVisible();
}

test.describe('Testing E2E Toko Maranatha', () => {
	test('1. halaman utama dan produk berhasil menampilkan daftar kartu produk', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByRole('heading', { name: 'Produk Terbaru' })).toBeVisible();
		const kartuBeranda = page.locator('a[href^="/products/"]');
		await expect(kartuBeranda).toHaveCount(4);

		await page.goto('/products');
		await expect(page.getByRole('heading', { name: 'Semua Produk' })).toBeVisible();
		const semuaKartu = page.locator('a[href^="/products/"]');
		expect(await semuaKartu.count()).toBeGreaterThanOrEqual(8);
	});

	test('2. tambah barang ke keranjang mengupdate badge dan jumlah tetap tersimpan saat reload', async ({ page }) => {
		await page.goto('/products');
		await tungguHalamanSiap(page);
		await page.locator('a[href^="/products/"]').first().click();

		const inputJumlah = page.getByLabel('Jumlah');
		await expect(inputJumlah).toBeVisible();
		await inputJumlah.fill('2');
		await page.getByRole('button', { name: 'Tambah ke Cart' }).click();

		const badgeKeranjang = page.getByTestId('cart-badge');
		await expect(badgeKeranjang).toHaveText('2');

		await page.reload();
		await tungguHalamanSiap(page);
		await expect(page.getByTestId('cart-badge')).toHaveText('2');

		await page.goto('/cart');
		await tungguHalamanSiap(page);
		const jumlahDiKeranjang = page.locator('input[type="number"]').first();
		await expect(jumlahDiKeranjang).toHaveValue('2');
		await page.reload();
		await expect(page.locator('input[type="number"]').first()).toHaveValue('2');
	});

	test('3 & 4. proses checkout buat pesanan pending, admin approve, status berubah jadi sudah dibayar', async ({ page }) => {
		await page.goto('/products');
		await tungguHalamanSiap(page);
		await page.locator('a[href^="/products/"]').first().click();

		await expect(page.getByRole('button', { name: 'Tambah ke Cart' })).toBeVisible();
		await page.getByRole('button', { name: 'Tambah ke Cart' }).click();
		await expect(page.getByTestId('cart-badge')).toHaveText('1');

		await page.goto('/cart');
		await tungguHalamanSiap(page);
		await page.getByRole('link', { name: 'Lanjut ke Checkout' }).click();
		await expect(page).toHaveURL(/\/checkout$/);

		await page.getByLabel('Nama').fill('Siti Aminah');
		await page.getByLabel('Email').fill('siti@example.com');
		await page.getByLabel('Telepon').fill('081234567890');
		await page.getByLabel('Alamat Pengiriman').fill('Jl. Diponegoro No. 20, Bandung');
		await page.getByRole('button', { name: 'Buat Pesanan' }).click();

		await expect(page).toHaveURL(/\/order\/ORD-[A-Z0-9]{8}$/);
		const kodePesanan = page.url().split('/').pop()!;
		await expect(page.getByText('Menunggu Pembayaran')).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Instruksi Pembayaran' })).toBeVisible();

		await page.goto('/admin');
		await tungguHalamanSiap(page);
		await page.getByLabel('Password Admin').fill(PASSWORD_ADMIN);
		await page.getByRole('button', { name: 'Masuk' }).click();

		const kartuPesanan = page.locator('.p-4', { hasText: kodePesanan });
		await expect(kartuPesanan).toBeVisible();
		await kartuPesanan.getByRole('button', { name: 'Approve' }).click();
		await expect(kartuPesanan).toHaveCount(0);

		await page.goto(`/order/${kodePesanan}`);
		await expect(page.getByText('Sudah Dibayar')).toBeVisible();
		await expect(page.getByText(/Pembayaran diterima/)).toBeVisible();
	});

	test('5. daftar akun member baru, logout, login ulang, lalu logout lagi', async ({ page }) => {
		const emailBaru = `tes-${Date.now()}@example.com`;
		const namaMember = 'Mahasiswa Baru';
		const passwordMember = 'rahasia123';

		await page.goto('/register');
		await tungguHalamanSiap(page);
		await page.getByLabel('Nama').fill(namaMember);
		await page.getByLabel('Email').fill(emailBaru);
		await page.getByLabel('Password (min. 6 karakter)').fill(passwordMember);
		await page.getByRole('button', { name: 'Daftar' }).click();

		await expect(page).toHaveURL(/\/$/);
		await expect(page.getByRole('banner').getByText(namaMember)).toBeVisible();

		await page.getByRole('button', { name: 'Logout' }).click();
		await expect(page.getByRole('link', { name: 'Login' })).toBeVisible();

		await page.getByRole('link', { name: 'Login' }).click();
		await expect(page).toHaveURL(/\/login$/);
		await page.getByLabel('Email').fill(emailBaru);
		await page.getByLabel('Password').fill(passwordMember);
		await page.getByRole('button', { name: 'Login' }).click();

		await expect(page).toHaveURL(/\/$/);
		await expect(page.getByRole('banner').getByText(namaMember)).toBeVisible();

		await page.getByRole('button', { name: 'Logout' }).click();
		await expect(page.getByRole('link', { name: 'Login' })).toBeVisible();
	});
});