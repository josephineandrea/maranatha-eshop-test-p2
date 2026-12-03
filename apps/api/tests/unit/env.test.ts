import { describe, test, expect, afterEach } from "bun:test";
import { envFromProcess } from "../../src/env";

const envAsli = { ...process.env };

const dataEnvValid: Record<string, string> = {
  ADMIN_PASSWORD: "test_pw",
  ADMIN_SESSION_SECRET: "key-secret",
  SHIPPING_FLAT_FEE: "15000",
  BANK_NAME: "BCA",
  BANK_ACCOUNT_NUMBER: "123",
  BANK_ACCOUNT_HOLDER: "PT ABC",
  S3_BUCKET: "bucket",
  S3_REGION: "us-east-1",
  S3_ENDPOINT: "http://localhost:9000",
  S3_PUBLIC_BASE_URL: "http://localhost:9000/bucket",
  S3_ACCESS_KEY_ID: "key",
  S3_SECRET_ACCESS_KEY: "secret",
};

function isiSemuaEnv() {
  for (const [kunci, nilai] of Object.entries(dataEnvValid)) {
    process.env[kunci] = nilai;
  }
}

afterEach(() => {
  for (const kunci of Object.keys(process.env)) {
    if (!(kunci in envAsli)) delete process.env[kunci];
  }
  Object.assign(process.env, envAsli);
});

describe("envFromProcess", () => {
  test("mengembalikan objek Env yang sesuai kalau semua variabel wajib diisi", () => {
    isiSemuaEnv();
    const hasilEnv = envFromProcess();

    expect(hasilEnv).toEqual({
      adminPassword: "test_pw",
      adminSessionSecret: "key-secret",
      shippingFlatFee: 15000,
      bankName: "BCA",
      bankAccountNumber: "123",
      bankAccountHolder: "PT ABC",
      s3Bucket: "bucket",
      s3Region: "us-east-1",
      s3Endpoint: "http://localhost:9000",
      s3PublicBaseUrl: "http://localhost:9000/bucket",
      awsAccessKeyId: "key",
      awsSecretAccessKey: "secret",
    });
  });

  test("menggunakan nilai default kalau variabel opsional seperti SHIPPING_FLAT_FEE atau S3_REGION kosong", () => {
    isiSemuaEnv();
    delete process.env.SHIPPING_FLAT_FEE;
    delete process.env.S3_REGION;
    delete process.env.S3_ENDPOINT;

    const hasilEnv = envFromProcess();
    expect(hasilEnv.shippingFlatFee).toBe(0);
    expect(hasilEnv.s3Region).toBe("us-east-1");
    expect(hasilEnv.s3Endpoint).toBeUndefined();
  });

  test("muncul error kalau salah satu variabel env wajib dihapus atau kosong", () => {
    const daftarWajib = [
      "ADMIN_PASSWORD",
      "ADMIN_SESSION_SECRET",
      "BANK_NAME",
      "BANK_ACCOUNT_NUMBER",
      "BANK_ACCOUNT_HOLDER",
      "S3_BUCKET",
      "S3_PUBLIC_BASE_URL",
      "S3_ACCESS_KEY_ID",
      "S3_SECRET_ACCESS_KEY",
    ];

    for (const kunci of daftarWajib) {
      isiSemuaEnv();
      delete process.env[kunci];
      expect(() => envFromProcess()).toThrow(`env ${kunci} is required`);
    }
  });
});