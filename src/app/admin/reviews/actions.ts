"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { productReviews } from "@/db/schema";
import { assertAdminSession } from "@/lib/admin-auth";

export async function toggleReviewPublishAction(
  id: string,
  isPublished: boolean,
) {
  await assertAdminSession();
  const db = getDb();
  await db
    .update(productReviews)
    .set({ isPublished })
    .where(eq(productReviews.id, id));
  revalidatePath("/admin/reviews");
  revalidatePath("/produk");
}

export async function deleteReviewAction(id: string) {
  await assertAdminSession();
  const db = getDb();
  await db.delete(productReviews).where(eq(productReviews.id, id));
  revalidatePath("/admin/reviews");
  revalidatePath("/produk");
}
