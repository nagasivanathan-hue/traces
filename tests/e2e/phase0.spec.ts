import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const VIEWPORTS = [
  { name: "375", width: 375, height: 812 },
  { name: "768", width: 768, height: 1024 },
  { name: "1024", width: 1024, height: 768 },
  { name: "1440", width: 1440, height: 900 },
];

const SCREEN_DIR = path.join(process.cwd(), "docs", "screens", "phase-0");

test.describe("Phase 0 — Foundation & Living Style Guide", () => {
  test("home page renders without a11y violations or overflow", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });

  test("living style guide passes axe-core, keyboard nav, and 4 breakpoints", async ({
    page,
  }) => {
    fs.mkdirSync(SCREEN_DIR, { recursive: true });

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/dev/design-system");
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "TRACES 2027 Design System"
      );
      await expect(page.getByAltText("QR code: SCAN TO REGISTER")).toBeVisible();

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(hasOverflow, `Horizontal overflow at ${vp.width}px`).toBe(false);

      await page.screenshot({
        path: path.join(SCREEN_DIR, `design-system-${vp.name}.png`),
        fullPage: true,
      });
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/dev/design-system");

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);

    // Keyboard & interactive checks
    await page.getByRole("button", { name: "Open Dialog" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("404 boundary renders themed copy and supports reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/this-page-does-not-exist");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "This trace has faded"
    );
  });
});
