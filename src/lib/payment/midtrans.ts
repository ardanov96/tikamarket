import { createHash, timingSafeEqual } from "node:crypto";
import type {
  CreatePaymentInvoiceInput,
  ParsedPaymentWebhook,
  PaymentInvoiceResult,
  PaymentProvider,
} from "./base";

export class MidtransProvider implements PaymentProvider {
  readonly name = "midtrans";

  constructor(
    private readonly serverKey: string,
    private readonly isProduction: boolean,
  ) {}

  private get snapUrl(): string {
    return this.isProduction
      ? "https://app.midtrans.com/snap/v1/transactions"
      : "https://app.sandbox.midtrans.com/snap/v1/transactions";
  }

  async createInvoice(
    input: CreatePaymentInvoiceInput,
  ): Promise<PaymentInvoiceResult> {
    const authHeader = Buffer.from(`${this.serverKey}:`).toString("base64");
    const itemDetails = input.items.map((item) => ({
      id: item.sku,
      price: item.priceIdr,
      quantity: item.quantity,
      name: item.name.slice(0, 50),
    }));

    if (input.shippingCostIdr > 0) {
      itemDetails.push({
        id: "SHIPPING",
        price: input.shippingCostIdr,
        quantity: 1,
        name: "Ongkos Kirim",
      });
    }

    if (input.packagingFeeIdr > 0) {
      itemDetails.push({
        id: "COLD-PACK",
        price: input.packagingFeeIdr,
        quantity: 1,
        name: "Kemasan Dingin (Thermal & Ice Gel)",
      });
    }

    if (input.discountIdr && input.discountIdr > 0) {
      itemDetails.push({
        id: "VOUCHER-DISCOUNT",
        price: -input.discountIdr,
        quantity: 1,
        name: input.voucherCode
          ? `Diskon Voucher (${input.voucherCode})`.slice(0, 50)
          : "Diskon Voucher",
      });
    }

    const payload = {
      transaction_details: {
        order_id: input.orderNumber,
        gross_amount: input.amountIdr,
      },
      customer_details: {
        first_name: input.customerName,
        email: input.customerEmail || "pelanggan@tikafresh.id",
        phone: input.customerPhone,
      },
      item_details: itemDetails,
      callbacks: {
        finish: input.successRedirectUrl,
        error: input.failureRedirectUrl,
      },
    };

    const res = await fetch(this.snapUrl, {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Midtrans Snap error (${res.status}): ${errText}`);
    }

    const data = (await res.json()) as {
      token: string;
      redirect_url: string;
    };

    return {
      provider: this.name,
      externalRef: input.orderNumber,
      paymentUrl: data.redirect_url,
      snapToken: data.token,
      rawPayload: data as unknown as Record<string, unknown>,
    };
  }

  verifyWebhook(rawBody: string): boolean {
    if (!this.serverKey) return false;
    try {
      const data = JSON.parse(rawBody) as Record<string, unknown>;
      const orderId = String(data.order_id ?? "");
      const statusCode = String(data.status_code ?? "");
      const grossAmount = String(data.gross_amount ?? "");
      const signatureKey = String(data.signature_key ?? "");
      if (!orderId || !statusCode || !grossAmount || !signatureKey) {
        return false;
      }

      const expected = createHash("sha512")
        .update(`${orderId}${statusCode}${grossAmount}${this.serverKey}`)
        .digest("hex");

      const a = Buffer.from(expected, "utf8");
      const b = Buffer.from(signatureKey, "utf8");
      return a.length === b.length && timingSafeEqual(a, b);
    } catch {
      return false;
    }
  }

  parseWebhook(payload: Record<string, unknown>): ParsedPaymentWebhook | null {
    const orderNumber = String(payload.order_id ?? "");
    const transactionStatus = String(payload.transaction_status ?? "");
    const fraudStatus = String(payload.fraud_status ?? "accept");
    if (!orderNumber || !transactionStatus) return null;

    let status: "paid" | "failed" | "pending" = "pending";
    if (
      transactionStatus === "settlement" ||
      (transactionStatus === "capture" && fraudStatus === "accept")
    ) {
      status = "paid";
    } else if (
      transactionStatus === "deny" ||
      transactionStatus === "cancel" ||
      transactionStatus === "expire" ||
      transactionStatus === "failure"
    ) {
      status = "failed";
    }

    return {
      orderNumber,
      externalRef: String(payload.transaction_id ?? orderNumber),
      status,
      method: payload.payment_type ? String(payload.payment_type) : undefined,
      amountIdr: payload.gross_amount
        ? Math.round(Number(payload.gross_amount))
        : undefined,
      paidAt: status === "paid" ? new Date() : undefined,
      rawPayload: payload,
    };
  }
}
