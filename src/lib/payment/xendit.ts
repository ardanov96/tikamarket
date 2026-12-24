import { timingSafeEqual } from "node:crypto";
import type {
  CreatePaymentInvoiceInput,
  ParsedPaymentWebhook,
  PaymentInvoiceResult,
  PaymentProvider,
} from "./base";

export class XenditProvider implements PaymentProvider {
  readonly name = "xendit";

  constructor(
    private readonly secretKey: string,
    private readonly webhookToken: string,
  ) {}

  async createInvoice(
    input: CreatePaymentInvoiceInput,
  ): Promise<PaymentInvoiceResult> {
    const authHeader = Buffer.from(`${this.secretKey}:`).toString("base64");

    const res = await fetch("https://api.xendit.co/v2/invoices", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        external_id: input.orderNumber,
        amount: input.amountIdr,
        currency: "IDR",
        payer_email: input.customerEmail || "pelanggan@tikafresh.id",
        description: `Pembayaran Pesanan Tika Fresh ${input.orderNumber}`,
        invoice_duration: 2700,
        success_redirect_url: input.successRedirectUrl,
        failure_redirect_url: input.failureRedirectUrl,
        customer: {
          given_names: input.customerName,
          mobile_number: input.customerPhone,
          email: input.customerEmail || undefined,
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Xendit Invoice error (${res.status}): ${errText}`);
    }

    const data = (await res.json()) as {
      id: string;
      invoice_url: string;
    };

    return {
      provider: this.name,
      externalRef: data.id,
      paymentUrl: data.invoice_url,
      rawPayload: data as unknown as Record<string, unknown>,
    };
  }

  verifyWebhook(_rawBody: string, headers: Headers): boolean {
    if (!this.webhookToken) return false;
    const token = headers.get("x-callback-token") ?? "";
    if (!token) return false;

    const a = Buffer.from(this.webhookToken, "utf8");
    const b = Buffer.from(token, "utf8");
    return a.length === b.length && timingSafeEqual(a, b);
  }

  parseWebhook(payload: Record<string, unknown>): ParsedPaymentWebhook | null {
    const orderNumber = String(payload.external_id ?? "");
    const rawStatus = String(payload.status ?? "").toUpperCase();
    if (!orderNumber || !rawStatus) return null;

    let status: "paid" | "failed" | "pending" = "pending";
    if (rawStatus === "PAID" || rawStatus === "SETTLED") {
      status = "paid";
    } else if (rawStatus === "EXPIRED" || rawStatus === "FAILED") {
      status = "failed";
    }

    return {
      orderNumber,
      externalRef: String(payload.id ?? orderNumber),
      status,
      method: payload.payment_channel
        ? String(payload.payment_channel)
        : payload.payment_method
          ? String(payload.payment_method)
          : undefined,
      amountIdr: payload.amount ? Math.round(Number(payload.amount)) : undefined,
      paidAt: payload.paid_at
        ? new Date(String(payload.paid_at))
        : status === "paid"
          ? new Date()
          : undefined,
      rawPayload: payload,
    };
  }
}
