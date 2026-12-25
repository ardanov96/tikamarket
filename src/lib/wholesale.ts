export interface WholesaleTier {
  minQty: number;
  discountPercent: number;
}

export function normalizeWholesaleTiers(raw: unknown): WholesaleTier[] {
  if (!Array.isArray(raw)) return [];
  const valid = raw
    .map((entry) => ({
      minQty: Math.floor(Number((entry as WholesaleTier)?.minQty ?? 0)),
      discountPercent: Math.min(
        80,
        Math.max(1, Math.floor(Number((entry as WholesaleTier)?.discountPercent ?? 0))),
      ),
    }))
    .filter((t) => t.minQty >= 2 && Number.isFinite(t.discountPercent));

  const dedup = new Map<number, number>();
  for (const t of valid) {
    dedup.set(t.minQty, t.discountPercent);
  }

  return Array.from(dedup.entries())
    .map(([minQty, discountPercent]) => ({ minQty, discountPercent }))
    .sort((a, b) => a.minQty - b.minQty);
}

export function getProductWholesaleTiers(
  metadata: Record<string, unknown> | null | undefined,
): WholesaleTier[] {
  if (!metadata || typeof metadata !== "object") return [];
  return normalizeWholesaleTiers(metadata.wholesaleTiers);
}

export function resolveTieredUnitPrice(
  baseUnitPriceIdr: number,
  quantity: number,
  tiers?: WholesaleTier[] | null,
): {
  unitPriceIdr: number;
  appliedTier: WholesaleTier | null;
  savingsPerUnitIdr: number;
} {
  const normalized = normalizeWholesaleTiers(tiers);
  let matched: WholesaleTier | null = null;
  for (const tier of normalized) {
    if (quantity >= tier.minQty) {
      matched = tier;
    }
  }

  if (!matched) {
    return {
      unitPriceIdr: baseUnitPriceIdr,
      appliedTier: null,
      savingsPerUnitIdr: 0,
    };
  }

  const unitPriceIdr = Math.max(
    100,
    Math.round((baseUnitPriceIdr * (100 - matched.discountPercent)) / 100),
  );
  return {
    unitPriceIdr,
    appliedTier: matched,
    savingsPerUnitIdr: Math.max(0, baseUnitPriceIdr - unitPriceIdr),
  };
}
