import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const SCREEN_DIR = path.join(process.cwd(), "docs", "screens", "p3");
const WIDTHS = [375, 768, 1024, 1440] as const;

test.describe("P3 Lookup Security, Coherent Portal (F7), Protected Routes (F5) & Admin Core Gates", () => {
  test("removes Admin Console and College Delegation from public header, drawer, and footer (F5)", async ({
    page,
  }) => {
    await page.goto("/");

    const footer = page.locator("footer");
    await expect(footer.getByRole("link", { name: /Admin Console/i })).toHaveCount(0);
    await expect(footer.getByRole("link", { name: /College Delegation/i })).toHaveCount(0);
    await expect(footer.locator('a[href="/admin"]')).toHaveCount(0);
    await expect(footer.locator('a[href="/college-dashboard"]')).toHaveCount(0);

    await page.getByRole("button", { name: /Open navigation menu/i }).click();
    await expect(page.getByRole("link", { name: /Admin Console/i })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /College Delegation/i })).toHaveCount(0);
  });

  test("redirects unauthenticated visits to /admin, /dashboard, and /college-dashboard without leaking data (F5)", async ({
    request,
  }) => {
    for (const route of [
      "/admin",
      "/admin/scanner",
      "/dashboard",
      "/dashboard/pass",
      "/college-dashboard",
    ]) {
      const res = await request.get(route, { maxRedirects: 0 });
      expect(res.status(), `${route} should redirect unauthenticated`).toBe(307);
      expect(res.headers()["location"]).toContain(`/login?next=${encodeURIComponent(route)}`);
      expect(res.headers()["cache-control"]).toContain("no-store");
      expect(res.headers()["x-robots-tag"]).toContain("noindex");
    }

    const portalRes = await request.get("/portal", { maxRedirects: 0 });
    expect(portalRes.status()).toBe(307);
    expect(portalRes.headers()["location"]).toContain("/lookup");
  });

  test("/lookup enforces ID + DOB only, /login integrates Participant Portal, and /schedule has zero participant PDF downloads (F7, L4)", async ({
    page,
  }) => {
    const res = await page.goto("/lookup");
    expect(res?.status()).toBe(200);
    await expect(page.getByLabel(/Participant ID/i)).toBeVisible();
    await expect(page.getByLabel(/Date of Birth/i)).toBeVisible();
    await expect(page.getByLabel(/Registered Email/i)).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Download (PNG|PDF)/i })).toHaveCount(0);

    await page.getByLabel(/Participant ID/i).fill("TRACESTONE_27_00000000");
    await page.getByLabel(/Date of Birth/i).fill("2005-05-10");
    await page.getByRole("button", { name: /View My Registration/i }).click();
    await expect(page.getByText("Details don't match").first()).toBeVisible();

    await page.goto("/login");
    await expect(page.getByRole("button", { name: /Create Account/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Participant Portal \(ID & DOB\)/i })).toBeVisible();

    await page.goto("/schedule");
    await expect(page.getByRole("button", { name: /Download PDF/i })).toHaveCount(0);
  });

  test("unauthenticated clients receive 401 on all P3 admin export, id-delivery, participant, college, and event endpoints", async ({
    request,
  }) => {
    const checks = [
      await request.get("/api/admin/exports/card?participantId=TRACESTONE_27_12345678&format=pdf"),
      await request.get("/api/admin/exports/report?scope=participants&format=csv"),
      await request.get("/api/admin/id-delivery"),
      await request.get("/api/admin/colleges"),
      await request.get("/api/admin/events"),
      await request.patch("/api/admin/participants", { data: {} }),
      await request.post("/api/admin/events/import", { data: { mode: "rulebook_draft" } }),
    ];

    for (const r of checks) {
      expect(r.status()).toBe(401);
      expect(r.headers()["x-robots-tag"]).toContain("noindex");
    }
  });

  test("captures 375/768/1024/1440px P3 verification screenshots with zero horizontal overflow", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    fs.mkdirSync(SCREEN_DIR, { recursive: true });
    for (const route of [
      { name: "lookup", path: "/lookup" },
      { name: "login", path: "/login" },
    ]) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route.path);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        expect(overflow, `Overflow on ${route.path} at ${width}px`).toBe(false);
        await page.screenshot({
          path: path.join(SCREEN_DIR, `${route.name}-${width}.png`),
        });
      }
    }
  });
});
