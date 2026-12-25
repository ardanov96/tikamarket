import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const dbConfigured = Boolean(process.env.DATABASE_URL);
  let dbHealthy = false;

  if (dbConfigured) {
    try {
      const db = getDb();
      await db.execute(sql`SELECT 1`);
      dbHealthy = true;
    } catch {
      dbHealthy = false;
    }
  }

  const ok = !dbConfigured || dbHealthy;

  return NextResponse.json(
    {
      status: ok ? "ok" : "degraded",
      app: "tika-fresh",
      databaseConfigured: dbConfigured,
      databaseConnected: dbHealthy,
      shippingProvider: process.env.BITESHIP_API_KEY
        ? "biteship"
        : "static_fallback",
      timestamp: new Date().toISOString(),
    },
    { status: ok ? 200 : 503 },
  );
}
