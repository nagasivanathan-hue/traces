import { NextResponse } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { getAuth, isAuthConfigured } from "@/lib/auth";

export async function GET(request: Request) {
  if (!isAuthConfigured()) {
    return NextResponse.json(
      { error: "Authentication service is not configured yet." },
      { status: 503 }
    );
  }
  const handlers = toNextJsHandler(getAuth());
  return handlers.GET(request);
}

export async function POST(request: Request) {
  const pathname = new URL(request.url).pathname;
  if (pathname.includes("/sign-up")) {
    return NextResponse.json(
      { error: "Public account registration is disabled." },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }
  if (!isAuthConfigured()) {
    return NextResponse.json(
      { error: "Authentication service is not configured yet." },
      { status: 503 }
    );
  }
  const handlers = toNextJsHandler(getAuth());
  return handlers.POST(request);
}
