import type { PaymentProvider } from "./base";
import { DevMockPaymentProvider } from "./fallback";
import { MidtransProvider } from "./midtrans";
import { XenditProvider } from "./xendit";

export * from "./base";

export function getPaymentProvider(): PaymentProvider {
  const preferred = (process.env.PAYMENT_PROVIDER ?? "midtrans").toLowerCase();
  const midtransKey = process.env.MIDTRANS_SERVER_KEY?.trim() ?? "";
  const xenditKey = process.env.XENDIT_SECRET_KEY?.trim() ?? "";
  const xenditToken = process.env.XENDIT_WEBHOOK_TOKEN?.trim() ?? "";

  if (preferred === "xendit" && xenditKey) {
    return new XenditProvider(xenditKey, xenditToken);
  }
  if (midtransKey) {
    return new MidtransProvider(
      midtransKey,
      process.env.MIDTRANS_IS_PRODUCTION === "true",
    );
  }
  if (xenditKey) {
    return new XenditProvider(xenditKey, xenditToken);
  }
  return new DevMockPaymentProvider();
}

export function getWebhookPaymentProvider(headers: Headers): PaymentProvider {
  if (headers.get("x-callback-token")) {
    return new XenditProvider(
      process.env.XENDIT_SECRET_KEY?.trim() ?? "",
      process.env.XENDIT_WEBHOOK_TOKEN?.trim() ?? "",
    );
  }
  const midtransKey = process.env.MIDTRANS_SERVER_KEY?.trim() ?? "";
  if (midtransKey) {
    return new MidtransProvider(
      midtransKey,
      process.env.MIDTRANS_IS_PRODUCTION === "true",
    );
  }
  return new DevMockPaymentProvider();
}
