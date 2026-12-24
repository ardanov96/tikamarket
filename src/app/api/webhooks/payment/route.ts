import { NextRequest, NextResponse } from "next/server";
import { applyPaymentStatusTransition } from "@/lib/order-service";
import { getWebhookPaymentProvider } from "@/lib/payment";

export async function POST(request: NextRequest) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { error: "Database belum terkonfigurasi" },
      { status: 503 },
    );
  }

  const rawBody = await request.text();
  const provider = getWebhookPaymentProvider(request.headers);

  if (!provider.verifyWebhook(rawBody, request.headers)) {
    return NextResponse.json(
      { error: "Signature webhook tidak valid" },
      { status: 401 },
    );
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = provider.parseWebhook(payload);
  if (!parsed) {
    return NextResponse.json(
      { error: "Payload webhook tidak dapat diparsing" },
      { status: 400 },
    );
  }

  const result = await applyPaymentStatusTransition(parsed);
  if (!result.found) {
    return NextResponse.json({ error: "Order tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    alreadyProcessed: result.alreadyProcessed,
    status: result.status,
  });
}
