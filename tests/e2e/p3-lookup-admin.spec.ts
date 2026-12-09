import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const SCREEN_DIR = path.join(process.cwd(), "docs", "screens", "p3");
const WIDTHS = [375, 768, 1024, 1440] as const;

test.describe("P3 Lookup Security, Zero Participant Downloads & Admin Core Gates", () => {
  test("/lookup prompts for Participant ID + DOB only (no email) and never reveals which field failed", async ({
    page,
  }) => {
    const res = await page.goto("/lookup");
    expect(res?.status()).toBe(200);
    await expect(page.getByLabel(/Participant ID/i)).toBeVisible();
    await expect(page.getByLabel(/Date of Birth/i)).toBeVisible();
    await expect(page.getByLabel(/Registered Email/i)).toHaveCount(0);

    // Zero download buttons on /lookup
    await expect(page.getByRole("button", { name: /Download (PNG|PDF)/i })).toHaveCount(0);

    await page.getByLabel(/Participant ID/i).fill("TRACESTONE_27_00000000");
    await page.getByLabel(/Date of Birth/i).fill("2005-05-10");
    await page.getByRole("button", { name: /View My Registration/i }).click();

    await expect(page.getByText("Details don't match").first()).toBeVisible();
  });

  test("unauthenticated clients receive 401 on all P3 admin export, participant, college, and event import endpoints", async ({
    request,
  }) => {
    const checks = [
      await request.get("/api/admin/exports/card?participantId=TRACESTONE_27_12345678&format=pdf"),
      await request.get("/api/admin/exports/report?scope=participants&format=csv"),
      await request.get("/api/admin/colleges"),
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
      { name: "admin", path: "/admin" },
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
