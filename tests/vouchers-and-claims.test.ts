import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateVoucherDiscount,
  normalizeVoucherCode,
} from "../src/lib/vouchers";
import { sendTransactionalEmail } from "../src/lib/notifications/email";
import { notifyOwnerAlert } from "../src/lib/notifications/owner-alert";
import {
  getAvailableDeliveryDates,
  isValidScheduledDate,
} from "../src/lib/delivery-schedule";

test("evaluateVoucherDiscount menghitung nominal tetap, persen dengan batas atas, dan subsidi ongkir", () => {
  assert.equal(normalizeVoucherCode(" pupuan segar "), "PUPUANSEGAR");

  const fixed = evaluateVoucherDiscount(
    {
      code: "PUPUANSEGAR",
      description: "Potongan Rp 15.000",
      discountType: "fixed_amount",
      discountValue: 15000,
      maxDiscountIdr: null,
      minSubtotalIdr: 100000,
      usageLimit: 10,
      usedCount: 2,
      startsAt: null,
      expiresAt: null,
      isActive: true,
    },
    { subtotalIdr: 120000, shippingCostIdr: 25000 },
  );
  assert.equal(fixed.valid, true);
  assert.equal(fixed.discountIdr, 15000);

  const percent = evaluateVoucherDiscount(
    {
      code: "PANEN20",
      description: "Diskon 20% maks 30rb",
      discountType: "percent",
      discountValue: 20,
      maxDiscountIdr: 30000,
      minSubtotalIdr: 50000,
      usageLimit: null,
      usedCount: 0,
      startsAt: null,
      expiresAt: null,
      isActive: true,
    },
    { subtotalIdr: 200000, shippingCostIdr: 20000 },
  );
  assert.equal(percent.valid, true);
  assert.equal(percent.discountIdr, 30000);

  const shipping = evaluateVoucherDiscount(
    {
      code: "SUBSIDIONGKIR",
      description: "Subsidi ongkir s/d 15rb",
      discountType: "free_shipping",
      discountValue: 15000,
      maxDiscountIdr: null,
      minSubtotalIdr: 100000,
      usageLimit: null,
      usedCount: 0,
      startsAt: null,
      expiresAt: null,
      isActive: true,
    },
    { subtotalIdr: 150000, shippingCostIdr: 12000 },
  );
  assert.equal(shipping.valid, true);
  assert.equal(shipping.discountIdr, 12000);
});

test("evaluateVoucherDiscount menolak voucher kedaluwarsa, kuota habis, atau kurang minimal belanja", () => {
  const past = new Date(Date.now() - 86400_000);
  const expired = evaluateVoucherDiscount(
    {
      code: "EXPIRED",
      description: "Sudah lewat",
      discountType: "fixed_amount",
      discountValue: 10000,
      maxDiscountIdr: null,
      minSubtotalIdr: 0,
      usageLimit: null,
      usedCount: 0,
      startsAt: null,
      expiresAt: past,
      isActive: true,
    },
    { subtotalIdr: 100000, shippingCostIdr: 15000 },
  );
  assert.equal(expired.valid, false);

  const quotaFull = evaluateVoucherDiscount(
    {
      code: "HABIS",
      description: "Kuota habis",
      discountType: "fixed_amount",
      discountValue: 10000,
      maxDiscountIdr: null,
      minSubtotalIdr: 0,
      usageLimit: 5,
      usedCount: 5,
      startsAt: null,
      expiresAt: null,
      isActive: true,
    },
    { subtotalIdr: 100000, shippingCostIdr: 15000 },
  );
  assert.equal(quotaFull.valid, false);

  const lowSubtotal = evaluateVoucherDiscount(
    {
      code: "MIN100",
      description: "Min 100rb",
      discountType: "fixed_amount",
      discountValue: 10000,
      maxDiscountIdr: null,
      minSubtotalIdr: 100000,
      usageLimit: null,
      usedCount: 0,
      startsAt: null,
      expiresAt: null,
      isActive: true,
    },
    { subtotalIdr: 80000, shippingCostIdr: 15000 },
  );
  assert.equal(lowSubtotal.valid, false);
});

test("sendTransactionalEmail & notifyOwnerAlert aman non-blocking saat SMTP/Telegram belum dikonfigurasi", async () => {
  const emailRes = await sendTransactionalEmail({
    to: "pembeli@example.com",
    subject: "Test",
    text: "Test",
    html: "<p>Test</p>",
  });
  assert.equal(emailRes.sent, false);

  const alertRes = await notifyOwnerAlert({
    title: "Order Test",
    lines: ["Baris 1"],
  });
  assert.equal(alertRes.telegramSent, false);
  assert.equal(alertRes.emailSent, false);
});

test("getAvailableDeliveryDates mengikuti cutoff 12:00 WITA dan melewati hari Minggu", () => {
  // Jumat 2026-12-25 pukul 10:00 WITA (= 02:00 UTC) -> hari ini tersedia
  const fridayMorning = new Date("2026-12-25T02:00:00.000Z");
  const morningDates = getAvailableDeliveryDates(fridayMorning, 4);
  assert.equal(morningDates.length, 4);
  assert.equal(morningDates[0].date, "2026-12-25");
  assert.equal(morningDates[0].isSameDay, true);
  assert.equal(morningDates[1].date, "2026-12-26"); // Sabtu
  assert.equal(morningDates[2].date, "2026-12-28"); // Senin (lewati Minggu 27 Des)
  assert.equal(isValidScheduledDate("2026-12-27", fridayMorning), false);

  // Jumat 2026-12-25 pukul 13:00 WITA (= 05:00 UTC) -> mulai Sabtu 26 Des
  const fridayAfternoon = new Date("2026-12-25T05:00:00.000Z");
  const afternoonDates = getAvailableDeliveryDates(fridayAfternoon, 3);
  assert.equal(afternoonDates[0].date, "2026-12-26");
  assert.equal(afternoonDates[0].isSameDay, false);
});
