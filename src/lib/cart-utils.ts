import type { StorageType } from "@/lib/shipping/base";
import { resolveTieredUnitPrice, type WholesaleTier } from "@/lib/wholesale";

export interface CartItemSummaryInput {
  priceIdr: number;
  wholesaleTiers?: WholesaleTier[];
  weightGrams: number;
  packagingWeightGrams: number;
  requiresColdPackaging: boolean;
  storageType: StorageType;
  shelfLifeDays: number;
  allowedCourierSegments: Array<"local_instant" | "domestic_perishable">;
  quantity: number;
}

export interface PerishableCartSummary {
  totalItems: number;
  subtotalIdr: number;
  netWeightGrams: number;
  coldPackagingWeightGrams: number;
  totalShippingWeightGrams: number;
  hasColdItems: boolean;
  hasFrozenItems: boolean;
  supportsDomesticPaxel: boolean;
  minShelfLifeDays: number | null;
}

export function summarizePerishableCart(
  items: CartItemSummaryInput[],
): PerishableCartSummary {
  if (items.length === 0) {
    return {
      totalItems: 0,
      subtotalIdr: 0,
      netWeightGrams: 0,
      coldPackagingWeightGrams: 0,
      totalShippingWeightGrams: 0,
      hasColdItems: false,
      hasFrozenItems: false,
      supportsDomesticPaxel: true,
      minShelfLifeDays: null,
    };
  }

  let totalItems = 0;
  let subtotalIdr = 0;
  let netWeightGrams = 0;
  let coldQty = 0;
  let maxColdPackaging = 0;
  let maxAmbientPackaging = 0;
  let hasFrozenItems = false;
  let supportsDomesticPaxel = true;
  let minShelfLifeDays = Infinity;

  for (const item of items) {
    const tiered = resolveTieredUnitPrice(
      item.priceIdr,
      item.quantity,
      item.wholesaleTiers,
    );
    totalItems += item.quantity;
    subtotalIdr += tiered.unitPriceIdr * item.quantity;
    netWeightGrams += item.weightGrams * item.quantity;

    const isCold = item.requiresColdPackaging || item.storageType !== "ambient";
    if (isCold) {
      coldQty += item.quantity;
      maxColdPackaging = Math.max(maxColdPackaging, item.packagingWeightGrams);
    } else {
      maxAmbientPackaging = Math.max(
        maxAmbientPackaging,
        item.packagingWeightGrams,
      );
    }

    if (item.storageType === "frozen") {
      hasFrozenItems = true;
    }

    if (!item.allowedCourierSegments.includes("domestic_perishable")) {
      supportsDomesticPaxel = false;
    }

    if (item.shelfLifeDays < minShelfLifeDays) {
      minShelfLifeDays = item.shelfLifeDays;
    }
  }

  const hasColdItems = coldQty > 0;
  // Kemasan dingin (thermal bag + ice gel dasar + tambahan gel per item dingin berikutnya)
  const coldPackagingWeightGrams = hasColdItems
    ? Math.max(200, maxColdPackaging) + Math.max(0, coldQty - 1) * 50
    : maxAmbientPackaging;

  return {
    totalItems,
    subtotalIdr,
    netWeightGrams,
    coldPackagingWeightGrams,
    totalShippingWeightGrams: netWeightGrams + coldPackagingWeightGrams,
    hasColdItems,
    hasFrozenItems,
    supportsDomesticPaxel,
    minShelfLifeDays: Number.isFinite(minShelfLifeDays)
      ? minShelfLifeDays
      : null,
  };
}
