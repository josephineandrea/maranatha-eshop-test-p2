import { describe, test, expect } from "bun:test";
import { createOrderSchema } from "shared";

const dataPesananValid = {
  customerName: "Jungkook",
  customerEmail: "jungkook@maranatha.ac.id",
  customerPhone: "084623374837",
  shippingAddress: "Jl. Bangtan No. 10, Bandung",
  items: [{ productId: 1, qty: 2 }],
};

describe("createOrderSchema", () => {
  test("menerima input valid dan menghapus field harga atau total yang dikirim client", () => {
    const hasil = createOrderSchema.safeParse({
      ...dataPesananValid,
      subtotal: 1,
      total: 1,
      shippingFee: 0,
      items: [{ productId: 1, qty: 2, unitPrice: 1, price: 1 }],
    });

    expect(hasil.success).toBe(true);
    if (hasil.success) {
      expect(hasil.data).toEqual(dataPesananValid);
      expect("total" in hasil.data).toBe(false);
      expect("unitPrice" in hasil.data.items[0]!).toBe(false);
    }
  });

  test("menolak format email yang tidak valid", () => {
    const hasil = createOrderSchema.safeParse({
      ...dataPesananValid,
      customerEmail: "bukan-email",
    });
    expect(hasil.success).toBe(false);
  });

  test("menolak qty lebih dari 99 dan menerima qty maksimal 99", () => {
    const batasAman = createOrderSchema.safeParse({
      ...dataPesananValid,
      items: [{ productId: 1, qty: 99 }],
    });
    expect(batasAman.success).toBe(true);

    const melebihiBatas = createOrderSchema.safeParse({
      ...dataPesananValid,
      items: [{ productId: 1, qty: 100 }],
    });
    expect(melebihiBatas.success).toBe(false);
  });

  test("menolak alamat pengiriman yang kurang dari 10 karakter", () => {
    const hasil = createOrderSchema.safeParse({
      ...dataPesananValid,
      shippingAddress: "Pendek",
    });
    expect(hasil.success).toBe(false);
  });
});