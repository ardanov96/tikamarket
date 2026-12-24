import { createHash, createHmac } from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import { MidtransProvider } from "../src/lib/payment/midtrans";
import { XenditProvider } from "../src/lib/payment/xendit";
import { checkRateLimit } from "../src/lib/rate-limit";
import {
  parseBiteshipWebhook,
  verifyBiteshipWebhook,
} from "../src/lib/shipping/biteship-webhook";

test("MidtransProvider memverifikasi signature SHA512 dan mem-parsing settlement", () => {
  const serverKey = "SB-Mid-server-TESTKEY";
  const provider = new MidtransProvider(serverKey, false);
  const orderId = "TF-20261224-ABCD";
  const statusCode = "200";
  const grossAmount = "85000.00";
  const signatureKey = createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest("hex");

  const payload = {
    order_id: orderId,
    status_code: statusCode,
    gross_amount: grossAmount,
    signature_key: signatureKey,
    transaction_status: "settlement",
    payment_type: "qris",
    transaction_id: "mid-tx-01",
  };

  assert.equal(provider.verifyWebhook(JSON.stringify(payload)), true);

  const parsed = provider.parseWebhook(payload);
  assert.ok(parsed);
  assert.equal(parsed.status, "paid");
  assert.equal(parsed.orderNumber, orderId);
  assert.equal(parsed.method, "qris");

  // Tampered signature should fail
  assert.equal(
    provider.verifyWebhook(
      JSON.stringify({ ...payload, signature_key: "0".repeat(128) }),
    ),
    false,
  );
});

test("XenditProvider memverifikasi x-callback-token dan mem-parsing status", () => {
  const provider = new XenditProvider("xnd_test", "secret_callback_123");
  const validHeaders = new Headers({ "x-callback-token": "secret_callback_123" });
  const badHeaders = new Headers({ "x-callback-token": "wrong_token" });

  assert.equal(provider.verifyWebhook("{}", validHeaders), true);
  assert.equal(provider.verifyWebhook("{}", badHeaders), false);

  const parsedPaid = provider.parseWebhook({
    id: "xnd-inv-1",
    external_id: "TF-20261224-XYZ1",
    status: "PAID",
    payment_channel: "QRIS",
    amount: 120000,
  });
  assert.equal(parsedPaid?.status, "paid");
  assert.equal(parsedPaid?.orderNumber, "TF-20261224-XYZ1");

  const parsedExpired = provider.parseWebhook({
    id: "xnd-inv-2",
    external_id: "TF-20261224-XYZ2",
    status: "EXPIRED",
  });
  assert.equal(parsedExpired?.status, "failed");
});

test("checkRateLimit membatasi request melebihi kuota window", () => {
  const key = `test-ip-${Date.now()}`;
  assert.equal(checkRateLimit(key, 2, 10_000).allowed, true);
  assert.equal(checkRateLimit(key, 2, 10_000).allowed, true);
  const third = checkRateLimit(key, 2, 10_000);
  assert.equal(third.allowed, false);
  assert.ok(third.retryAfterSeconds >= 1);
});

test("Biteship webhook memverifikasi signature/token dan memetakan status kurir", () => {
  const secret = "biteship-secret-test";
  const body = JSON.stringify({
    order_id: "bs-123",
    courier_waybill_id: "EM.998877",
    status: "picked",
  });
  const sig = createHmac("sha256", secret).update(body).digest("hex");

  assert.equal(
    verifyBiteshipWebhook(
      body,
      new Headers({ "x-biteship-signature": sig }),
      new URLSearchParams(),
      secret,
    ),
    true,
  );
  assert.equal(
    verifyBiteshipWebhook(
      body,
      new Headers(),
      new URLSearchParams({ token: secret }),
      secret,
    ),
    true,
  );
  assert.equal(
    verifyBiteshipWebhook(
      body,
      new Headers(),
      new URLSearchParams({ token: "wrong" }),
      secret,
    ),
    false,
  );

  const picked = parseBiteshipWebhook({
    order_id: "bs-123",
    courier_waybill_id: "EM.998877",
    status: "picked",
  });
  assert.equal(picked?.mappedOrderStatus, "shipped");

  const delivered = parseBiteshipWebhook({
    order_id: "bs-123",
    status: "delivered",
  });
  assert.equal(delivered?.mappedOrderStatus, "delivered");

  const failedPickup = parseBiteshipWebhook({
    order_id: "bs-123",
    status: "courier_not_found",
  });
  assert.equal(failedPickup?.mappedOrderStatus, null);
});
