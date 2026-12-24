import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { applyPaymentStatusTransition } from "@/lib/order-service";
import { getPaymentProvider } from "@/lib/payment";

const mockSchema = z.object({
  orderNumber: z.string().min(1),
  status: z.enum(["paid", "failed"]),
});

export async function POST(request: NextRequest) {
  const provider = getPaymentProvider();
  if (provider.name !== "dev_mock" || process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Simulasi pembayaran hanya tersedia pada mode dev_mock." },
      { status: 403 },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = mockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
  }

  const result = await applyPaymentStatusTransition({
    orderNumber: parsed.data.orderNumber,
    externalRef: `MOCK-${parsed.data.orderNumber}`,
    status: parsed.data.status,
    method: "mock_qris",
    paidAt: parsed.data.status === "paid" ? new Date() : undefined,
    rawPayload: parsed.data,
  });

  if (!result.found) {
    return NextResponse.json({ error: "Order tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, status: result.status });
}
