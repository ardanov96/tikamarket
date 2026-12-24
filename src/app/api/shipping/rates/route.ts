import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { summarizePerishableCart } from "@/lib/cart-utils";
import { listPublicProducts } from "@/lib/catalog";
import {
  COLD_PACKAGING_FEE_IDR,
  MAX_BALI_INSTANT_DISTANCE_KM,
  getPickupCutoffNotice,
} from "@/lib/pricing";
import { getShippingProvider } from "@/lib/shipping";
import { calculateHaversineKm } from "@/lib/shipping/biteship";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const ratesRequestSchema = z.object({
  segment: z.enum(["local_instant", "domestic_perishable"]),
  postalCode: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().nullable().optional(),
        quantity: z.number().int().min(1),
      }),
    )
    .min(1)
    .max(50),
});

export async function POST(request: NextRequest) {
  const rl = checkRateLimit(`rates:${getClientIp(request)}`, 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan cek ongkir." },
      { status: 429 },
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
  }

  const parsed = ratesRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Data tujuan pengiriman tidak lengkap" },
      { status: 400 },
    );
  }

  const { segment, postalCode, lat, lng, items } = parsed.data;
  const { items: catalogItems } = await listPublicProducts();
  const productMap = new Map(catalogItems.map((c) => [c.product.id, c]));

  const rateItems = [];
  const summaryInputs = [];

  for (const item of items) {
    const entry = productMap.get(item.productId);
    if (!entry) {
      return NextResponse.json(
        { error: "Produk tidak ditemukan di katalog aktif." },
        { status: 400 },
      );
    }

    const { product, variants } = entry;
    if (!product.allowedCourierSegments.includes(segment)) {
      return NextResponse.json(
        {
          error: `Produk "${product.name}" tidak mendukung segmen pengiriman ${segment === "local_instant" ? "Instant Bali" : "Luar Kota (Paxel)"}.`,
        },
        { status: 400 },
      );
    }

    const variant = item.variantId
      ? variants.find((v) => v.id === item.variantId)
      : undefined;
    const priceIdr = variant ? variant.priceIdr : product.basePriceIdr;
    const weightGrams = variant ? variant.weightGrams : product.weightGrams;

    rateItems.push({
      name: variant ? `${product.name} (${variant.name})` : product.name,
      quantity: item.quantity,
      weightGrams,
      priceIdr,
      storageType: product.storageType,
      shelfLifeDays: product.shelfLifeDays,
    });

    summaryInputs.push({
      priceIdr,
      weightGrams,
      packagingWeightGrams: product.packagingWeightGrams,
      requiresColdPackaging: product.requiresColdPackaging,
      storageType: product.storageType,
      shelfLifeDays: product.shelfLifeDays,
      allowedCourierSegments: product.allowedCourierSegments,
      quantity: item.quantity,
    });
  }

  const summary = summarizePerishableCart(summaryInputs);

  let distanceKm: number | null = null;
  if (segment === "local_instant") {
    if (lat === undefined || lng === undefined) {
      return NextResponse.json(
        { error: "Tentukan titik lokasi peta di Bali untuk pengiriman Instant." },
        { status: 400 },
      );
    }
    const originLat = Number(process.env.STORE_ORIGIN_LAT ?? -8.3167);
    const originLng = Number(process.env.STORE_ORIGIN_LNG ?? 115.0167);
    distanceKm = Number(
      calculateHaversineKm(originLat, originLng, lat, lng).toFixed(1),
    );
    if (distanceKm > MAX_BALI_INSTANT_DISTANCE_KM) {
      return NextResponse.json(
        {
          error: `Jarak tujuan (${distanceKm} km) melebihi batas pengiriman Instant (${MAX_BALI_INSTANT_DISTANCE_KM} km). Silakan pilih pengiriman Paxel.`,
          distanceKm,
        },
        { status: 400 },
      );
    }
  } else if (!postalCode || postalCode.trim().length < 5) {
    return NextResponse.json(
      { error: "Masukkan kode pos 5 digit tujuan untuk cek ongkir Paxel." },
      { status: 400 },
    );
  }

  const provider = getShippingProvider();
  const rates = await provider.getRates({
    segment,
    destinationPostalCode: postalCode?.trim(),
    destinationLat: lat,
    destinationLng: lng,
    items: rateItems,
    packagingWeightGrams: summary.coldPackagingWeightGrams,
  });

  const packagingFeeIdr = summary.hasColdItems ? COLD_PACKAGING_FEE_IDR : 0;

  return NextResponse.json({
    provider: provider.name,
    rates,
    summary,
    packagingFeeIdr,
    distanceKm,
    cutoffNotice: getPickupCutoffNotice(),
  });
}
