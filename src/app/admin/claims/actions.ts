"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { freshnessClaims, orders, orderStatusHistory } from "@/db/schema";
import { assertAdminSession } from "@/lib/admin-auth";
import { sendCustomerClaimEmail } from "@/lib/notifications/email";

const reviewSchema = z.object({
  claimId: z.string().min(1),
  status: z.enum(["approved_refund", "approved_reship", "rejected"]),
  refundAmountIdr: z.coerce.number().int().min(0).default(0),
  adminNotes: z.string().max(1000).optional(),
});

export async function reviewClaimAction(input: {
  claimId: string;
  status: "approved_refund" | "approved_reship" | "rejected";
  refundAmountIdr: number;
  adminNotes?: string;
}) {
  const session = await assertAdminSession();
  const parsed = reviewSchema.parse(input);
  const db = getDb();

  let updatedClaim: typeof freshnessClaims.$inferSelect | null = null;

  await db.transaction(async (tx) => {
    const [claim] = await tx
      .select()
      .from(freshnessClaims)
      .where(eq(freshnessClaims.id, parsed.claimId))
      .limit(1);

    if (!claim) {
      throw new Error("Tiket klaim tidak ditemukan.");
    }

    await tx
      .update(freshnessClaims)
      .set({
        status: parsed.status,
        refundAmountIdr:
          parsed.status === "approved_refund" ? parsed.refundAmountIdr : 0,
        adminNotes: parsed.adminNotes?.trim() || null,
        reviewedBy: session.user.email,
        reviewedAt: new Date(),
      })
      .where(eq(freshnessClaims.id, claim.id));

    if (parsed.status === "approved_refund") {
      await tx
        .update(orders)
        .set({ paymentStatus: "refunded", status: "returned" })
        .where(eq(orders.id, claim.orderId));
    }

    await tx.insert(orderStatusHistory).values({
      orderId: claim.orderId,
      fromStatus: null,
      toStatus: parsed.status === "approved_refund" ? "returned" : "delivered",
      changedBy: `admin:${session.user.email}`,
      reason: `Klaim garansi 6 jam ditinjau (${parsed.status})${parsed.adminNotes ? `: ${parsed.adminNotes}` : ""}`,
    });

    updatedClaim = claim;
  });

  if (updatedClaim) {
    const c: typeof freshnessClaims.$inferSelect = updatedClaim;
    await sendCustomerClaimEmail({
      to: c.customerEmail,
      orderNumber: c.orderNumber,
      customerName: c.customerName,
      status: parsed.status,
      refundAmountIdr:
        parsed.status === "approved_refund" ? parsed.refundAmountIdr : 0,
      adminNotes: parsed.adminNotes,
    }).catch(() => null);
  }

  revalidatePath("/admin/claims");
  revalidatePath("/admin/orders");
}
