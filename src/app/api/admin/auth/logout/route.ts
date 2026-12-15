import { NextResponse } from "next/server";
import { getAuth, isAuthConfigured } from "@/lib/auth/core";
import { NO_STORE_ADMIN_HEADERS, verifyMutatingOrigin } from "@/lib/security/admin-request";

export async function POST(request: Request) {
  const originCheck = verifyMutatingOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  if (!isAuthConfigured()) {
    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE_ADMIN_HEADERS });
  }

  try {
    const auth = getAuth();
    const authRes = await auth.api.signOut({
      headers: request.headers,
      asResponse: true,
    });
    const res = NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE_ADMIN_HEADERS });
    const setCookie = authRes.headers.get("set-cookie");
    if (setCookie) {
      res.headers.set("set-cookie", setCookie);
    }
    return res;
  } catch {
    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE_ADMIN_HEADERS });
  }
}
