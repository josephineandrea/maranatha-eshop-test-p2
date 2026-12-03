import { describe, test, expect } from "bun:test";
import { createS3Presigner } from "../../src/lib/s3";
import type { Env } from "../../src/env";

const envCoba: Env = {
  adminPassword: "password123",
  adminSessionSecret: "admin",
  shippingFlatFee: 10000,
  bankName: "BCA",
  bankAccountNumber: "12345678",
  bankAccountHolder: "Toko Maranatha",
  s3Bucket: "toko-bucket",
  s3Region: "us-east-1",
  s3Endpoint: "http://localhost:9000",
  s3PublicBaseUrl: "http://localhost:9000/toko-bucket",
  awsAccessKeyId: "key-akses",
  awsSecretAccessKey: "key-secret",
};

describe("createS3Presigner", () => {
  const s3 = createS3Presigner(envCoba);

  test("harus error kalau upload file selain gambar", async () => {
    await expect(
      s3.createPresignedUpload({ filename: "laporan.pdf", contentType: "application/pdf" })
    ).rejects.toThrow("INVALID_CONTENT_TYPE");

    await expect(
      s3.createPresignedUpload({ filename: "script.html", contentType: "text/html" })
    ).rejects.toThrow("INVALID_CONTENT_TYPE");
  });

  test("berhasil kalau upload file gambar jpg, png, atau webp", async () => {
    const daftarFile = [
      { nama: "produk1.jpg", tipe: "image/jpeg" },
      { nama: "baju.png", tipe: "image/png" },
      { nama: "promo.webp", tipe: "image/webp" },
    ];

    for (const file of daftarFile) {
      const hasil = await s3.createPresignedUpload({
        filename: file.nama,
        contentType: file.tipe,
      });

      expect(hasil.fields.key).toMatch(
        new RegExp(`^products/[0-9a-f-]{36}-${file.nama}$`)
      );
      expect(hasil.publicUrl).toBe(`${envCoba.s3PublicBaseUrl}/${hasil.fields.key}`);
      expect(hasil.uploadUrl).toContain("toko-bucket");
    }
  });
});