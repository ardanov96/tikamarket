import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "tika-fresh",
    databaseConfigured: Boolean(process.env.DATABASE_URL),
    shippingProvider: process.env.BITESHIP_API_KEY ? "biteship" : "static_fallback",
    timestamp: new Date().toISOString(),
  });
}
