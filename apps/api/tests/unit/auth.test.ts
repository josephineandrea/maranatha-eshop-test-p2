import { describe, test, expect } from "bun:test";
import { adminToken, adminPasswordMatches } from "../../src/lib/auth";

describe("adminToken", () => {
  test("isi teks sama akan menghasilkan token yang sama, kalau beda, token berbeda", () => {
    const t1 = adminToken("contohteksasaluntuktest");
    const t2 = adminToken("contohteksasaluntuktest");
    const t3 = adminToken("contohteksasaluntuktestdua");

    expect(t1).toBe(t2);
    expect(t1).not.toBe(t3);
    expect(t1.length).toBeGreaterThan(0);
  });
});

describe("adminPasswordMatches", () => {
  test("return true jika passwordnya sama persis", () => {
    expect(adminPasswordMatches("admin123", "admin123")).toBe(true);
  });

  test("return false jika password salah meskipus sama panjangnya", () => {
    expect(adminPasswordMatches("admin124", "admin123")).toBe(false);
  });

  test("return false yang tidak error ketika panjang password beda", () => {
    expect(adminPasswordMatches("short", "admin123")).toBe(false);
    expect(adminPasswordMatches("very-long-password", "admin123")).toBe(false);
    expect(adminPasswordMatches("", "admin123")).toBe(false);
  });
});