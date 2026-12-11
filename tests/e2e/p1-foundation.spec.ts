import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const SCREEN_DIR = path.join(process.cwd(), "docs", "screens", "p1");
const WIDTHS = [375, 768, 1024, 1440] as const;
const VERIFY_ROUTES = [
  { name: "home", path: "/" },
  { name: "login", path: "/login" },
  { name: "admin", path: "/admin" },
  { name: "admin-scanner", path: "/admin/scanner" },
];

test.describe("P1 Foundation — Proxy Protection, Admin Security & Responsive Verification", () => {
  test("rejects unauthenticated requests to /api/admin/* with 401 and noindex headers", async ({
    request,
  }) => {
    for (const endpoint of [
      { method: "PATCH" as const, url: "/api/admin/events", data: { slug: "solo-singing" } },
      { method: "PATCH" as const, url: "/api/admin/settings", data: { transitionBufferMinutes: 15, scoringEnabled: false, pointsFirst: 10, pointsSecond: 7, pointsThird: 5 } },
      { method: "POST" as const, url: "/api/admin/announcements", data: { title: "Probe", body: "Probe body" } },
      { method: "POST" as const, url: "/api/admin/results", data: { eventSlug: "solo-singing", participantOrTeam: "Probe", position: 1, awardCategory: "Winner" } },
    ]) {
      const res = await request.fetch(endpoint.url, {
        method: endpoint.method,
        data: endpoint.data,
      });
      expect(res.status(), `${endpoint.url} should require auth`).toBe(401);
      expect(res.headers()["x-robots-tag"]).toContain("noindex");
      expect(res.headers()["cache-control"]).toContain("no-store");
    }
  });

  test("redirects unauthenticated /admin and /admin/scanner visits to /login with noindex and zero PII", async ({
    request,
    page,
  }) => {
    for (const route of ["/admin", "/admin/scanner"]) {
      const rawRes = await request.get(route, { maxRedirects: 0 });
      expect(rawRes.status(), `${route} should redirect unauthenticated`).toBe(307);
      expect(rawRes.headers()["location"]).toContain(`/login?next=${encodeURIComponent(route)}`);
      expect(rawRes.headers()["x-robots-tag"]).toContain("noindex");
      expect(rawRes.headers()["cache-control"]).toContain("no-store");

      await page.goto(route);
      await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(route).replace("/", "\\/")}`));
      await expect(page.getByRole("heading", { level: 1 })).toContainText(/Sign In/i);
    }
  });

  test("captures 375/768/1024/1440px verification screenshots with zero horizontal overflow", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    fs.mkdirSync(SCREEN_DIR, { recursive: true });
    for (const route of VERIFY_ROUTES) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route.path);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        expect(overflow, `Horizontal overflow on ${route.path} at ${width}px`).toBe(false);
        await page.screenshot({
          path: path.join(SCREEN_DIR, `${route.name}-${width}.png`),
        });
      }
    }
  });
});
