import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const SCREEN_DIR = path.join(process.cwd(), "docs", "screens", "p7");

test.describe("P7 — Hardening, DPDP Privacy, Health & Launch Readiness", () => {
  test("legacy unverified POST /api/registrations is retired (410) and /api/health responds cleanly", async ({
    request,
  }) => {
    const retired = await request.post("/api/registrations", { data: {} });
    expect(retired.status()).toBe(410);
    expect(retired.headers()["cache-control"]).toContain("no-store");

    const health = await request.get("/api/health");
    expect([200, 503]).toContain(health.status());
    const healthJson = await health.json();
    expect(typeof healthJson.latencyMs).toBe("number");
    expect(["ok", "degraded"]).toContain(healthJson.status);
  });

  test("JSON-LD Festival includes INR 531 Offer + ContactPoint + /privacy DPDP erasure queue", async ({
    page,
    request,
  }) => {
    const homeHtml = await (await request.get("/")).text();
    expect(homeHtml).toContain('"priceCurrency":"INR"');
    expect(homeHtml).toContain('"lowPrice":531');
    expect(homeHtml).toContain('+919003214100');

    // Privacy admin queue requires authentication
    const privAdmin = await request.get("/api/admin/privacy");
    expect(privAdmin.status()).toBe(401);
    expect(privAdmin.headers()["x-robots-tag"]).toContain("noindex");

    // Self-serve DPDP erasure request validates ID + DOB cleanly with generic error
    const freshId = `TRACESTONE_27_${String(Math.floor(10000000 + Math.random() * 89999999))}`;
    await page.goto("/legal/privacy");
    await expect(page.getByText(/Retention Schedule \(90 Days/i)).toBeVisible();
    await page.getByLabel(/Participant ID/i).fill(freshId);
    await page.getByLabel(/Date of Birth/i).fill("2005-05-10");
    await page.getByRole("button", { name: /Submit Erasure Request/i }).click();
    await expect(page.getByText("Details don't match").first()).toBeVisible();

    const axeResults = await new AxeBuilder({ page }).analyze();
    expect(axeResults.violations).toEqual([]);
  });

  test("lookup enforces 5-failure 15-min lockout (429) and webhook fails closed without valid signature", async ({
    request,
  }) => {
    const testId = `TRACESTONE_27_${String(Math.floor(10000000 + Math.random() * 89999999))}`;
    for (let i = 0; i < 5; i++) {
      const attempt = await request.post("/api/lookup", {
        data: { participantId: testId, dob: "2004-01-01" },
      });
      expect(attempt.status()).toBe(401);
      const errJson = await attempt.json();
      expect(errJson.error).toBe("Details don't match");
    }

    const sixthAttempt = await request.post("/api/lookup", {
      data: { participantId: testId, dob: "2004-01-01" },
    });
    expect(sixthAttempt.status()).toBe(429);
    const lockJson = await sixthAttempt.json();
    expect(lockJson.locked).toBe(true);

    const badWebhook = await request.post("/api/webhooks/razorpay", {
      headers: { "x-razorpay-signature": "forged_sig_value" },
      data: { event: "payment.captured" },
    });
    expect([400, 401, 503]).toContain(badWebhook.status());
  });

  test("captures P7 verification screenshots across desktop & mobile with zero overflow", async ({
    page,
  }) => {
    fs.mkdirSync(SCREEN_DIR, { recursive: true });
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/legal/privacy");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow).toBe(false);
      await page.screenshot({
        path: path.join(SCREEN_DIR, `privacy-${width}.png`),
        fullPage: false,
      });
    }
  });

  test("verifies F9 logo srcset sizing (no 3840px), <= 200 KB gz First-Load JS on /, and clean axe-core across all public routes", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });

    // Track home JS transfer weight (encodedBodySize approximates gzipped wire size)
    let homeJsBytes = 0;
    const imageUrls: string[] = [];
    page.on("response", async (res) => {
      const url = res.url();
      const rt = res.request().resourceType();
      if (rt === "script" && url.includes("/_next/static/")) {
        const len = Number(res.headers()["content-length"] ?? 0);
        if (len > 0) homeJsBytes += len;
      }
      if (rt === "image") {
        imageUrls.push(url);
      }
    });

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/", { waitUntil: "networkidle" });

    // F9: Never serve 3840px logo variant on mobile or desktop
    for (const imgUrl of imageUrls) {
      expect(imgUrl).not.toContain("w=3840");
    }
    expect(homeJsBytes).toBeLessThanOrEqual(200 * 1024);

    const routes = [
      "/",
      "/events",
      "/schedule",
      "/explore",
      "/leaderboard",
      "/team",
      "/hospitality",
      "/proshows",
      "/faq",
      "/lookup",
      "/register",
      "/contact",
      "/about",
      "/sponsors",
      "/gallery",
      "/legal/terms",
      "/legal/refund",
      "/legal/code-of-conduct",
    ];

    await page.setViewportSize({ width: 1280, height: 900 });
    for (const r of routes) {
      await page.goto(r);
      const axe = await new AxeBuilder({ page }).analyze();
      expect(axe.violations, `Axe violations on ${r}`).toEqual([]);
    }
  });

  test("unauthenticated requests to private portals, scanner, and exports fail closed with no-store & noindex", async ({
    request,
  }) => {
    for (const privatePage of [
      "/admin",
      "/admin/scanner",
      "/dashboard",
      "/dashboard/pass",
      "/college-dashboard",
    ]) {
      const res = await request.get(privatePage, { maxRedirects: 0 });
      expect(res.status(), `Expected 307 redirect on ${privatePage}`).toBe(307);
      expect(res.headers()["location"]).toContain("/login?next=");
      expect(res.headers()["cache-control"]).toContain("no-store");
    }

    for (const [method, endpoint] of [
      ["GET", "/api/admin/participants"],
      ["GET", "/api/admin/exports/card?participantId=TRACESTONE_27_12345678"],
      ["GET", "/api/admin/exports/report"],
      ["GET", "/api/scanner/roster"],
      ["POST", "/api/scanner/verify"],
      ["PATCH", "/api/dashboard/profile"],
    ] as const) {
      const res =
        method === "GET"
          ? await request.get(endpoint)
          : method === "POST"
            ? await request.post(endpoint, { data: {} })
            : await request.patch(endpoint, { data: {} });
      expect(res.status(), `Expected 401 on ${method} ${endpoint}`).toBe(401);
      expect(res.headers()["cache-control"]).toContain("no-store");
      expect(res.headers()["x-robots-tag"]).toContain("noindex");
    }
  });
});
