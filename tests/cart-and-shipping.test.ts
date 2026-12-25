import test from "node:test";
import assert from "node:assert/strict";
import { summarizePerishableCart } from "../src/lib/cart-utils";
import { calculateHaversineKm, StaticFallbackProvider } from "../src/lib/shipping/biteship";
import { PaxelMarketAdapter } from "../src/lib/integrations/paxel-market";
import {
  buildManualOrderWhatsAppMessage,
  buildWhatsAppUrl,
  OFFICIAL_WHATSAPP_NUMBER,
} from "../src/lib/contact";

test("summarizePerishableCart menghitung berat kemasan dingin & batas segmen", () => {
  const summary = summarizePerishableCart([
    {
      priceIdr: 55000,
      weightGrams: 1000,
      packagingWeightGrams: 200,
      requiresColdPackaging: true,
      storageType: "chiller",
      shelfLifeDays: 6,
      allowedCourierSegments: ["local_instant", "domestic_perishable"],
      quantity: 2,
    },
    {
      priceIdr: 68000,
      weightGrams: 250,
      packagingWeightGrams: 80,
      requiresColdPackaging: false,
      storageType: "ambient",
      shelfLifeDays: 180,
      allowedCourierSegments: ["local_instant", "domestic_perishable"],
      quantity: 1,
    },
  ]);

  assert.equal(summary.totalItems, 3);
  assert.equal(summary.subtotalIdr, 178000);
  assert.equal(summary.netWeightGrams, 2250);
  assert.equal(summary.coldPackagingWeightGrams, 250);
  assert.equal(summary.totalShippingWeightGrams, 2500);
  assert.equal(summary.hasColdItems, true);
  assert.equal(summary.hasFrozenItems, false);
  assert.equal(summary.supportsDomesticPaxel, true);
  assert.equal(summary.minShelfLifeDays, 6);
});

test("summarizePerishableCart mendeteksi keranjang Bali-only", () => {
  const summary = summarizePerishableCart([
    {
      priceIdr: 30000,
      weightGrams: 500,
      packagingWeightGrams: 100,
      requiresColdPackaging: true,
      storageType: "chiller",
      shelfLifeDays: 2,
      allowedCourierSegments: ["local_instant"],
      quantity: 1,
    },
  ]);

  assert.equal(summary.supportsDomesticPaxel, false);
  assert.equal(summary.minShelfLifeDays, 2);
});

test("calculateHaversineKm menghitung jarak Pupuan ke Denpasar secara akurat", () => {
  // Pupuan (-8.3167, 115.0167) ke Denpasar (-8.6705, 115.2126) ~ 44-46 km
  const km = calculateHaversineKm(-8.3167, 115.0167, -8.6705, 115.2126);
  assert.ok(km > 40 && km < 50, `Jarak terhitung: ${km}`);
});

test("StaticFallbackProvider mengembalikan GoSend/Grab untuk Bali dan Paxel untuk luar kota", async () => {
  const provider = new StaticFallbackProvider();
  const baliRates = await provider.getRates({
    segment: "local_instant",
    destinationLat: -8.67,
    destinationLng: 115.21,
    items: [
      {
        name: "Manggis",
        quantity: 1,
        weightGrams: 1000,
        priceIdr: 55000,
        storageType: "chiller",
        shelfLifeDays: 6,
      },
    ],
    packagingWeightGrams: 200,
  });
  assert.ok(baliRates.some((r) => r.courierCode === "gojek"));

  const paxelRates = await provider.getRates({
    segment: "domestic_perishable",
    destinationPostalCode: "12190",
    items: [
      {
        name: "Durian Beku",
        quantity: 1,
        weightGrams: 500,
        priceIdr: 95000,
        storageType: "frozen",
        shelfLifeDays: 14,
      },
    ],
    packagingWeightGrams: 250,
  });
  assert.ok(paxelRates.every((r) => r.courierCode === "paxel" && r.supportsColdChain));
});

test("PaxelMarketAdapter menghitung kuota stok dikurangi safety buffer", async () => {
  const adapter = new PaxelMarketAdapter();
  const res = await adapter.updateStock(
    {
      credentials: { merchantName: "Tika Farms" },
      config: { safetyBuffer: 3 },
    },
    { externalProductId: "PUP-MANGGIS-1KG", masterStock: 10 },
  );

  assert.equal(res.pushedStock, 7);
  assert.equal(res.mode, "manual_alert");
});

test("buildWhatsAppUrl dan buildManualOrderWhatsAppMessage mengarah ke nomor resmi owner", () => {
  assert.equal(OFFICIAL_WHATSAPP_NUMBER, "6285645454897");
  const msg = buildManualOrderWhatsAppMessage({
    items: [
      {
        name: "Manggis Organik Pupuan",
        variantName: "1 Kg",
        quantity: 2,
        priceIdr: 55000,
        weightGrams: 1000,
      },
    ],
    subtotalIdr: 110000,
    totalShippingWeightGrams: 2250,
    hasColdItems: true,
    customerName: "Budi",
  });
  const url = buildWhatsAppUrl(msg);
  assert.ok(url.startsWith("https://wa.me/6285645454897?text="));
  assert.ok(msg.includes("Manggis Organik Pupuan (1 Kg) x2"));
  assert.ok(msg.includes("perlu kemasan dingin"));
  assert.ok(msg.includes("Nama: Budi"));
});
