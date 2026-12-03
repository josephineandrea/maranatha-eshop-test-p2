import { describe, test, expect } from "bun:test";
import { Hono } from "hono";
import { memberToken, memberIdFromCookie, MEMBER_COOKIE } from "../../src/lib/member-session";
import type { Env } from "../../src/env";

const dummyEnv: Env = {
  adminPassword: "test_pw",
  adminSessionSecret: "key-secret",
  shippingFlatFee: 15000,
  bankName: "BCA",
  bankAccountNumber: "123",
  bankAccountHolder: "PT ABC",
  s3Bucket: "bucket",
  s3Region: "us-east-1",
  s3PublicBaseUrl: "http://localhost:9000/bucket",
  awsAccessKeyId: "key",
  awsSecretAccessKey: "secret",
};

describe("memberToken", () => {
  test("konsisten untuk secret dan id yang sama, tetapi unik untuk setiap pasangan secret dan id", () => {
    expect(memberToken("secret", 1)).toBe(memberToken("secret", 1));
    expect(memberToken("secret", 1)).not.toBe(memberToken("secret", 2));
    expect(memberToken("secret-a", 1)).not.toBe(memberToken("secret-b", 1));
  });
});

describe("memberIdFromCookie", () => {
  const app = new Hono();
  app.get("/check", (c) => c.json({ id: memberIdFromCookie(c, dummyEnv) }));

  test("return id member jika cookie valid", async () => {
    const token = memberToken(dummyEnv.adminSessionSecret, 42);
    const res = await app.request("/check", {
      headers: { cookie: `${MEMBER_COOKIE}=${token}` },
    });
    expect(await res.json()).toEqual({ id: 42 });
  });

  test("return null jika cookie invalid", async () => {
    const missing_cookie = await app.request("/check");
    expect(await missing_cookie.json()).toEqual({ id: null });

    const invalid_cookie = await app.request("/check", {
      headers: { cookie: `${MEMBER_COOKIE}=forged-token` },
    });
    expect(await invalid_cookie.json()).toEqual({ id: null });
  });
});