import { describe, test, expect } from "bun:test";
import { generateOrderCode } from "../../src/lib/order-code";

describe("Unit test generateOrderCode", () => {
  test("format harus ORD- + 8 karakter dan tidak ada huruf I, O, 0, 1", () => {
    const pola_kode = /^ORD-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/;
    const pola_dilarang = /[IO01]/;
    for (let i = 0; i < 500; i++) {
      const kode = generateOrderCode();
      expect(kode).toMatch(pola_kode);
      expect(pola_dilarang.test(kode.slice(4))).toBe(false);
    }
  });
});