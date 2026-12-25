"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { storeSettings } from "@/db/schema";
import { assertAdminSession } from "@/lib/admin-auth";

const settingsSchema = z.object({
  cutoffHourWita: z.coerce.number().int().min(6).max(20),
  maxDailyOrders: z.coerce.number().int().min(0).max(1000),
  closedDatesRaw: z.string().max(2000),
  announcementText: z.string().max(240).optional(),
});

export async function updateStoreSettingsAction(input: {
  cutoffHourWita: number;
  maxDailyOrders: number;
  closedDatesRaw: string;
  announcementText?: string;
}) {
  await assertAdminSession();
  const parsed = settingsSchema.parse(input);
  const closedDates = Array.from(
    new Set(
      parsed.closedDatesRaw
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s)),
    ),
  ).sort();

  const db = getDb();
  await db
    .insert(storeSettings)
    .values({
      id: "default",
      cutoffHourWita: parsed.cutoffHourWita,
      maxDailyOrders: parsed.maxDailyOrders,
      closedDates,
      announcementText: parsed.announcementText?.trim() || null,
    })
    .onDuplicateKeyUpdate({
      set: {
        cutoffHourWita: parsed.cutoffHourWita,
        maxDailyOrders: parsed.maxDailyOrders,
        closedDates,
        announcementText: parsed.announcementText?.trim() || null,
      },
    });

  revalidatePath("/admin/settings");
  revalidatePath("/checkout");
  revalidatePath("/");
}
