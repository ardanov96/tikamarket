import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { summarizePerishableCart } from "@/lib/cart-utils";
import { listPublicProducts } from "@/lib/catalog";
import { getProductWholesaleTiers } from "@/lib/wholesale";

const validateSchema = z.object({
  items: z
    .array(
      z.object({
        cartKey: z.string().min(1),
        productId: z.string().min(1),
        variantId: z.string().nullable().optional(),
        quantity: z.number().int().min(1),
      }),
    )
    .max(50),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
  }

  const parsed = validateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Format keranjang tidak valid" },
      { status: 400 },
    );
  }

  const { items: catalogItems } = await listPublicProducts();
  const productMap = new Map(catalogItems.map((c) => [c.product.id, c]));

  let hasIssues = false;
  const validated = [];
  const summaryInputs = [];

  for (const reqItem of parsed.data.items) {
    const entry = productMap.get(reqItem.productId);
    if (!entry || entry.product.status !== "active") {
      hasIssues = true;
      validated.push({
        cartKey: reqItem.cartKey,
        allowedQty: 0,
        available: false,
      });
      continue;
    }

    const { product, variants } = entry;
    if (variants.length > 0 && !reqItem.variantId) {
      hasIssues = true;
      validated.push({
        cartKey: reqItem.cartKey,
        allowedQty: 0,
        available: false,
      });
      continue;
    }

    const variant = reqItem.variantId
      ? variants.find((v) => v.id === reqItem.variantId)
      : undefined;

    if (reqItem.variantId && !variant) {
      hasIssues = true;
      validated.push({
        cartKey: reqItem.cartKey,
        allowedQty: 0,
        available: false,
      });
      continue;
    }

    const stock = variant ? variant.stock : product.stock;
    const priceIdr = variant ? variant.priceIdr : product.basePriceIdr;
    const wholesaleTiers = getProductWholesaleTiers(product.metadata);
    const weightGrams = variant ? variant.weightGrams : product.weightGrams;
    const allowedQty = Math.min(reqItem.quantity, Math.max(0, stock));

    if (allowedQty < reqItem.quantity || stock <= 0) {
      hasIssues = true;
    }

    if (allowedQty > 0) {
      summaryInputs.push({
        priceIdr,
        wholesaleTiers,
        weightGrams,
        packagingWeightGrams: product.packagingWeightGrams,
        requiresColdPackaging: product.requiresColdPackaging,
        storageType: product.storageType,
        shelfLifeDays: product.shelfLifeDays,
        allowedCourierSegments: product.allowedCourierSegments,
        quantity: allowedQty,
      });
    }

    validated.push({
      cartKey: reqItem.cartKey,
      priceIdr,
      wholesaleTiers,
      stock,
      weightGrams,
      packagingWeightGrams: product.packagingWeightGrams,
      requiresColdPackaging: product.requiresColdPackaging,
      storageType: product.storageType,
      shelfLifeDays: product.shelfLifeDays,
      allowedCourierSegments: product.allowedCourierSegments,
      allowedQty,
      available: allowedQty > 0,
    });
  }

  return NextResponse.json({
    hasIssues,
    items: validated,
    summary: summarizePerishableCart(summaryInputs),
  });
}
