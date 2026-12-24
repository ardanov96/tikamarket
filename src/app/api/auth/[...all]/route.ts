import { toNextJsHandler } from "better-auth/next-js";
import type { NextRequest } from "next/server";
import { getAuth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const { GET: handler } = toNextJsHandler(getAuth());
  return handler(request);
}

export async function POST(request: NextRequest) {
  const { POST: handler } = toNextJsHandler(getAuth());
  return handler(request);
}
