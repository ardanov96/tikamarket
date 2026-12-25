import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { orders, storeSettings } from "@/db/schema";
import {
  getAvailableDeliveryDates,
  type DeliveryDateOption,
  type DeliveryScheduleConfig,
} from "@/lib/delivery-schedule";

export interface EffectiveStoreSettings {
  cutoffHourWita: number;
  maxDailyOrders: number;
  closedDates: string[];
  announcementText: string;
}

export const DEFAULT_STORE_SETTINGS: EffectiveStoreSettings = {
  cutoffHourWita: 12,
  maxDailyOrders: 30,
  closedDates: [],
  announcementText: "",
};

export async function getStoreSettings(): Promise<EffectiveStoreSettings> {
  if (!process.env.DATABASE_URL) return DEFAULT_STORE_SETTINGS;
  try {
    const db = getDb();
    const [row] = await db
      .select()
      .from(storeSettings)
      .where(eq(storeSettings.id, "default"))
      .limit(1);

    if (!row) return DEFAULT_STORE_SETTINGS;
    return {
      cutoffHourWita: row.cutoffHourWita,
      maxDailyOrders: row.maxDailyOrders,
      closedDates: row.closedDates ?? [],
      announcementText: row.announcementText ?? "",
    };
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}

export async function getDeliveryScheduleConfig(): Promise<DeliveryScheduleConfig> {
  const settings = await getStoreSettings();
  const bookedCountsByDate: Record<string, number> = {};

  if (process.env.DATABASE_URL && settings.maxDailyOrders > 0) {
    try {
      const db = getDb();
      const rows = await db
        .select({
          date: orders.scheduledDeliveryDate,
          count: sql<number>`count(*)`,
        })
        .from(orders)
        .where(
          and(
            ne(orders.status, "cancelled"),
            inArray(orders.paymentStatus, ["pending", "paid"]),
          ),
        )
        .groupBy(orders.scheduledDeliveryDate);

      for (const r of rows) {
        if (r.date) {
          bookedCountsByDate[r.date] = Number(r.count ?? 0);
        }
      }
    } catch {
      // Abaikan jika gagal hitung slot
    }
  }

  return {
    cutoffHourWita: settings.cutoffHourWita,
    maxDailyOrders: settings.maxDailyOrders,
    closedDates: settings.closedDates,
    bookedCountsByDate,
  };
}

export async function getLiveDeliveryDateOptions(
  count = 6,
): Promise<DeliveryDateOption[]> {
  const config = await getDeliveryScheduleConfig();
  return getAvailableDeliveryDates(new Date(), count, config);
}
