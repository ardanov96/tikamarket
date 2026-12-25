"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { vouchers } from "@/db/schema";
import { assertAdminSession } from "@/lib/admin-auth";
import { normalizeVoucherCode } from "@/lib/vouchers";

const createVoucherSchema = z.object({
  code: z.string().min(3, "Kode minimal 3 karakter").max(48),
  description: z.string().min(3, "Deskripsi promo wajib diisi").max(191),
  discountType: z.enum(["fixed_amount", "percent", "free_shipping"]),
  discountValue: z.coerce.number().int().min(0),
  maxDiscountIdr: z.coerce.number().int().min(0).optional(),
  minSubtotalIdr: z.coerce.number().int().min(0).default(0),
  usageLimit: z.coerce.number().int().min(1).optional(),
  expiresAt: z.string().optional(),
});

export async function createVoucherAction(input: {
  code: string;
  description: string;
  discountType: "fixed_amount" | "percent" | "free_shipping";
  discountValue: number;
  maxDiscountIdr?: number;
  minSubtotalIdr: number;
  usageLimit?: number;
  expiresAt?: string;
}) {
  await assertAdminSession();
  const parsed = createVoucherSchema.parse(input);
  const code = normalizeVoucherCode(parsed.code);
  const db = getDb();

  const existing = await db
    .select({ id: vouchers.id })
    .from(vouchers)
    .where(eq(vouchers.code, code))
    .limit(1);
  if (existing.length > 0) {
    throw new Error(`Kode voucher "${code}" sudah ada.`);
  }

  await db.insert(vouchers).values({
    code,
    description: parsed.description.trim(),
    discountType: parsed.discountType,
    discountValue: parsed.discountValue,
    maxDiscountIdr: parsed.maxDiscountIdr || null,
    minSubtotalIdr: parsed.minSubtotalIdr,
    usageLimit: parsed.usageLimit || null,
    expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null,
    isActive: true,
  });

  revalidatePath("/admin/vouchers");
}

export async function toggleVoucherAction(id: string, isActive: boolean) {
  await assertAdminSession();
  const db = getDb();
  await db.update(vouchers).set({ isActive }).where(eq(vouchers.id, id));
  revalidatePath("/admin/vouchers");
}

export async function deleteVoucherAction(id: string) {
  await assertAdminSession();
  const db = getDb();
  await db.delete(vouchers).where(eq(vouchers.id, id));
  revalidatePath("/admin/vouchers");
}
