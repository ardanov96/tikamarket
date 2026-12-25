export interface PaymentItemInput {
  sku: string;
  name: string;
  quantity: number;
  priceIdr: number;
}

export interface CreatePaymentInvoiceInput {
  orderNumber: string;
  amountIdr: number;
  customerName: string;
  customerEmail?: string | null;
  customerPhone: string;
  items: PaymentItemInput[];
  shippingCostIdr: number;
  packagingFeeIdr: number;
  discountIdr?: number;
  voucherCode?: string | null;
  successRedirectUrl: string;
  failureRedirectUrl: string;
}

export interface PaymentInvoiceResult {
  provider: string;
  externalRef: string;
  paymentUrl: string;
  snapToken?: string;
  rawPayload?: Record<string, unknown>;
}

export interface ParsedPaymentWebhook {
  orderNumber: string;
  externalRef: string;
  status: "paid" | "failed" | "pending";
  method?: string;
  amountIdr?: number;
  paidAt?: Date;
  rawPayload: Record<string, unknown>;
}

export interface PaymentProvider {
  readonly name: string;
  createInvoice(input: CreatePaymentInvoiceInput): Promise<PaymentInvoiceResult>;
  verifyWebhook(rawBody: string, headers: Headers): boolean;
  parseWebhook(payload: Record<string, unknown>): ParsedPaymentWebhook | null;
}
