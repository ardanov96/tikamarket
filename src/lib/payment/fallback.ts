import type {
  CreatePaymentInvoiceInput,
  ParsedPaymentWebhook,
  PaymentInvoiceResult,
  PaymentProvider,
} from "./base";

/**
 * Mode development/sandbox internal saat server key Midtrans/Xendit belum diisi.
 */
export class DevMockPaymentProvider implements PaymentProvider {
  readonly name = "dev_mock";

  async createInvoice(
    input: CreatePaymentInvoiceInput,
  ): Promise<PaymentInvoiceResult> {
    const separator = input.successRedirectUrl.includes("?") ? "&" : "?";
    return {
      provider: this.name,
      externalRef: `MOCK-${input.orderNumber}`,
      paymentUrl: `${input.successRedirectUrl}${separator}mock=1`,
    };
  }

  verifyWebhook(): boolean {
    return process.env.NODE_ENV !== "production";
  }

  parseWebhook(payload: Record<string, unknown>): ParsedPaymentWebhook | null {
    const orderNumber = String(payload.orderNumber ?? "");
    const status = String(payload.status ?? "paid");
    if (!orderNumber) return null;

    return {
      orderNumber,
      externalRef: `MOCK-${orderNumber}`,
      status: status === "failed" ? "failed" : "paid",
      method: "mock_qris",
      paidAt: status === "paid" ? new Date() : undefined,
      rawPayload: payload,
    };
  }
}
