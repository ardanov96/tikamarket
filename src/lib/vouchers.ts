import type { Voucher } from "@/db/schema";

export interface VoucherEvalInput {
  subtotalIdr: number;
  shippingCostIdr: number;
  now?: Date;
}

export interface VoucherEvalResult {
  valid: boolean;
  code: string;
  discountIdr: number;
  label?: string;
  error?: string;
}

export function normalizeVoucherCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

/**
 * Menghitung potongan voucher secara deterministik untuk checkout webstore & validasi klien.
 */
export function evaluateVoucherDiscount(
  voucher: Pick<
    Voucher,
    | "code"
    | "description"
    | "discountType"
    | "discountValue"
    | "maxDiscountIdr"
    | "minSubtotalIdr"
    | "usageLimit"
    | "usedCount"
    | "startsAt"
    | "expiresAt"
    | "isActive"
  >,
  input: VoucherEvalInput,
): VoucherEvalResult {
  const now = input.now ?? new Date();
  const code = normalizeVoucherCode(voucher.code);

  if (!voucher.isActive) {
    return { valid: false, code, discountIdr: 0, error: "Voucher sedang nonaktif." };
  }

  if (voucher.startsAt && now < new Date(voucher.startsAt)) {
    return {
      valid: false,
      code,
      discountIdr: 0,
      error: "Periode promo voucher belum dimulai.",
    };
  }

  if (voucher.expiresAt && now > new Date(voucher.expiresAt)) {
    return {
      valid: false,
      code,
      discountIdr: 0,
      error: "Masa berlaku voucher sudah berakhir.",
    };
  }

  if (
    voucher.usageLimit !== null &&
    voucher.usageLimit !== undefined &&
    voucher.usedCount >= voucher.usageLimit
  ) {
    return {
      valid: false,
      code,
      discountIdr: 0,
      error: "Kuota pemakaian voucher sudah habis.",
    };
  }

  if (input.subtotalIdr < voucher.minSubtotalIdr) {
    return {
      valid: false,
      code,
      discountIdr: 0,
      error: `Minimal belanja produk Rp ${voucher.minSubtotalIdr.toLocaleString("id-ID")} untuk memakai voucher ini.`,
    };
  }

  let discountIdr = 0;

  if (voucher.discountType === "fixed_amount") {
    discountIdr = Math.min(Math.max(0, voucher.discountValue), input.subtotalIdr);
  } else if (voucher.discountType === "percent") {
    const pct = Math.min(100, Math.max(0, voucher.discountValue));
    const rawDiscount = Math.round((input.subtotalIdr * pct) / 100);
    const capped =
      voucher.maxDiscountIdr && voucher.maxDiscountIdr > 0
        ? Math.min(rawDiscount, voucher.maxDiscountIdr)
        : rawDiscount;
    discountIdr = Math.min(capped, input.subtotalIdr);
  } else if (voucher.discountType === "free_shipping") {
    if (input.shippingCostIdr <= 0) {
      return {
        valid: false,
        code,
        discountIdr: 0,
        error: "Pilih kurir pengiriman terlebih dahulu untuk menerapkan subsidi ongkir.",
      };
    }
    const maxSubsidy =
      voucher.discountValue > 0 ? voucher.discountValue : input.shippingCostIdr;
    discountIdr = Math.min(maxSubsidy, input.shippingCostIdr);
  }

  return {
    valid: true,
    code,
    discountIdr,
    label: voucher.description,
  };
}
