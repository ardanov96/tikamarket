import test from "node:test";
import assert from "node:assert/strict";
import { parseRestockContact } from "../src/lib/restock";
import {
  aggregateCustomerRows,
  normalizeIndonesianPhone,
} from "../src/lib/analytics/customers";
import { resolveTieredUnitPrice } from "../src/lib/wholesale";
import { summarizePerishableCart } from "../src/lib/cart-utils";
import {
  getAvailableDeliveryDates,
  isValidScheduledDate,
} from "../src/lib/delivery-schedule";

test("parseRestockContact mengenali nomor WhatsApp dan email dengan normalisasi", () => {
  const wa = parseRestockContact("0856-4545-4897");
  assert.equal(wa.valid, true);
  assert.equal(wa.channel, "whatsapp");
  assert.equal(wa.normalizedContact, "6285645454897");

  const email = parseRestockContact("  Pembeli@Example.COM ");
  assert.equal(email.valid, true);
  assert.equal(email.channel, "email");
  assert.equal(email.normalizedContact, "pembeli@example.com");

  const invalid = parseRestockContact("123");
  assert.equal(invalid.valid, false);
});

test("aggregateCustomerRows menggabungkan riwayat pembeli berdasarkan nomor HP ter-normalisasi", () => {
  assert.equal(normalizeIndonesianPhone("+62 812-3456-7890"), "6281234567890");
  assert.equal(normalizeIndonesianPhone("081234567890"), "6281234567890");

  const rows = aggregateCustomerRows([
    {
      customerName: "Ni Luh Putu",
      customerPhone: "081234567890",
      customerEmail: "putu@example.com",
      shippingAddress: {
        name: "Ni Luh Putu",
        phone: "081234567890",
        address: "Jl. Renon",
        city: "Denpasar",
        province: "Bali",
        postalCode: "80234",
      },
      paymentStatus: "paid",
      totalIdr: 120000,
      orderedAt: new Date("2026-12-20T05:00:00Z"),
      channelType: "webstore",
    },
    {
      customerName: "Putu Bali",
      customerPhone: "+62 812-3456-7890",
      customerEmail: null,
      shippingAddress: {
        name: "Putu Bali",
        phone: "+62 812-3456-7890",
        address: "Jl. Sudirman",
        city: "Jakarta Selatan",
        province: "DKI Jakarta",
        postalCode: "12190",
      },
      paymentStatus: "paid",
      totalIdr: 180000,
      orderedAt: new Date("2026-12-24T05:00:00Z"),
      channelType: "paxel_market",
    },
    {
      customerName: "Budi Unpaid",
      customerPhone: "081999888777",
      customerEmail: null,
      shippingAddress: {
        name: "Budi Unpaid",
        phone: "081999888777",
        address: "Jl. Merdeka",
        city: "Bandung",
        province: "Jawa Barat",
        postalCode: "40111",
      },
      paymentStatus: "pending",
      totalIdr: 90000,
      orderedAt: new Date("2026-12-22T05:00:00Z"),
      channelType: "webstore",
    },
  ]);

  assert.equal(rows.length, 2);
  assert.equal(rows[0].totalOrders, 2);
  assert.equal(rows[0].paidOrders, 2);
  assert.equal(rows[0].totalSpentIdr, 300000);
  assert.equal(rows[0].city, "Jakarta Selatan");
  assert.deepEqual(rows[0].channels, ["webstore", "paxel_market"]);
  assert.equal(rows[1].paidOrders, 0);
  assert.equal(rows[1].totalSpentIdr, 0);
});

test("resolveTieredUnitPrice dan summarizePerishableCart menghitung diskon grosir bertingkat", () => {
  const tiers = [
    { minQty: 3, discountPercent: 5 },
    { minQty: 5, discountPercent: 10 },
  ];
  assert.equal(resolveTieredUnitPrice(100000, 2, tiers).unitPriceIdr, 100000);
  assert.equal(resolveTieredUnitPrice(100000, 3, tiers).unitPriceIdr, 95000);
  assert.equal(resolveTieredUnitPrice(100000, 6, tiers).unitPriceIdr, 90000);

  const cartSummary = summarizePerishableCart([
    {
      priceIdr: 100000,
      wholesaleTiers: tiers,
      weightGrams: 1000,
      packagingWeightGrams: 200,
      requiresColdPackaging: true,
      storageType: "chiller",
      shelfLifeDays: 6,
      allowedCourierSegments: ["local_instant", "domestic_perishable"],
      quantity: 5,
    },
  ]);
  assert.equal(cartSummary.subtotalIdr, 450000);
});

test("getAvailableDeliveryDates menghormati closedDates libur kebun dan batas kuota harian", () => {
  const fridayMorning = new Date("2026-12-25T02:00:00.000Z"); // 10:00 WITA
  const dates = getAvailableDeliveryDates(fridayMorning, 3, {
    cutoffHourWita: 12,
    closedDates: ["2026-12-26"], // Sabtu libur
    maxDailyOrders: 5,
    bookedCountsByDate: {
      "2026-12-25": 5, // Jumat penuh
      "2026-12-28": 2, // Senin tersisa 3 slot
    },
  });

  // 2026-12-25 penuh, 2026-12-26 libur, 2026-12-27 Minggu -> langsung Senin 2026-12-28
  assert.equal(dates[0].date, "2026-12-28");
  assert.equal(dates[0].remainingSlots, 3);
  assert.equal(
    isValidScheduledDate("2026-12-26", fridayMorning, {
      closedDates: ["2026-12-26"],
    }),
    false,
  );
});
