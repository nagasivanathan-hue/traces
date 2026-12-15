import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE_NAMES = [
  "better-auth.session_token",
  "__Secure-better-auth.session_token",
];
const LOOKUP_SESSION_COOKIE = "traces27_lookup_session";

function hasAuthSessionCookie(request: NextRequest): boolean {
  return SESSION_COOKIE_NAMES.some((name) => Boolean(request.cookies.get(name)?.value));
}

function hasLookupSessionCookie(request: NextRequest): boolean {
  return Boolean(request.cookies.get(LOOKUP_SESSION_COOKIE)?.value);
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminApi =
    pathname.startsWith("/api/admin") ||
    pathname.startsWith("/api/scanner");
  const isDashboardApi = pathname.startsWith("/api/dashboard");
  const isAdminLoginPage = pathname === "/admin/login" || pathname === "/admin/login/";
  const isAdminPage =
    !isAdminLoginPage && (pathname === "/admin" || pathname.startsWith("/admin/"));
  const isCollegeDashboard =
    pathname === "/college-dashboard" || pathname.startsWith("/college-dashboard/");
  const isDashboardPage = pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isPrivatePortalPage = isAdminPage || isAdminLoginPage || isCollegeDashboard || isDashboardPage;
  const isLookupPage = pathname === "/lookup" || pathname.startsWith("/lookup/");

  const hasStaffSession = hasAuthSessionCookie(request);
  const hasParticipantSession = hasStaffSession || hasLookupSessionCookie(request);

  if (isAdminApi) {
    const isPublicAdminAuthEndpoint =
      pathname === "/api/admin/auth/login" ||
      pathname === "/api/admin/auth/reset-password";
    if (!hasStaffSession && !isPublicAdminAuthEndpoint) {
      return NextResponse.json(
        { error: "Admin authentication required.", code: "UNAUTHENTICATED" },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store",
            "X-Robots-Tag": "noindex, nofollow, noarchive",
          },
        }
      );
    }
    const res = NextResponse.next();
    res.headers.set("Cache-Control", "no-store");
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return res;
  }

  if (isDashboardApi) {
    if (!hasParticipantSession) {
      return NextResponse.json(
        { error: "Authentication required." },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store",
            "X-Robots-Tag": "noindex, nofollow, noarchive",
          },
        }
      );
    }
    const res = NextResponse.next();
    res.headers.set("Cache-Control", "no-store");
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return res;
  }

  if ((isAdminPage || isCollegeDashboard) && !hasStaffSession) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    const redirectRes = NextResponse.redirect(loginUrl);
    redirectRes.headers.set("Cache-Control", "private, no-store");
    redirectRes.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return redirectRes;
  }

  if (isDashboardPage && !hasParticipantSession) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    const redirectRes = NextResponse.redirect(loginUrl);
    redirectRes.headers.set("Cache-Control", "private, no-store");
    redirectRes.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return redirectRes;
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV !== "production";

  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' ${isDev ? "'unsafe-eval'" : ""} https://va.vercel-scripts.com https://checkout.razorpay.com https://challenges.cloudflare.com`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self' https://vitals.vercel-insights.com https://api.razorpay.com https://lumberjack.razorpay.com https://challenges.cloudflare.com",
    "frame-src https://api.razorpay.com https://checkout.razorpay.com https://challenges.cloudflare.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  if (isAdminPage) {
    requestHeaders.set("x-admin-session", hasStaffSession ? "present" : "missing");
  }

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  response.headers.set("Content-Security-Policy", csp);
  if (isPrivatePortalPage || isLookupPage) {
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return response;
}

export const config = {
  matcher: [
    "/api/admin/:path*",
    "/api/scanner/:path*",
    "/api/dashboard/:path*",
    {
      source:
        "/((?!api|_next/static|_next/image|favicon.ico|favicon.svg|favicon-16x16.png|favicon-32x32.png|apple-touch-icon.png|manifest.webmanifest|icons/|brand/|rulebooks/).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
