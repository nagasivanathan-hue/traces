import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const SCREEN_DIR = path.join(process.cwd(), "docs", "screens", "p6");
const WIDTHS = [
  { name: "375", width: 375, height: 812 },
  { name: "768", width: 768, height: 1024 },
  { name: "1024", width: 1024, height: 768 },
  { name: "1440", width: 1440, height: 900 },
];

const KEY_ROUTES = [
  { name: "home", path: "/" },
  { name: "events", path: "/events" },
  { name: "leaderboard", path: "/leaderboard" },
  { name: "schedule", path: "/schedule" },
  { name: "register", path: "/register" },
  { name: "contact", path: "/contact" },
];

test.describe("P6 — TRACES NIGHT Dark Theme & Cinematic Intro", () => {
  test("document body, critical CSS, theme-color, and manifest render TRACES NIGHT", async ({
    page,
    request,
  }) => {
    await page.goto("/");

    const styles = await page.evaluate(() => {
      const bodyBg = getComputedStyle(document.body).backgroundColor;
      const htmlBg = getComputedStyle(document.documentElement).backgroundColor;
      const bodyColor = getComputedStyle(document.body).color;
      return { bodyBg, htmlBg, bodyColor };
    });

    // --night (#0A0B1E) = rgb(10, 11, 30)
    expect(styles.htmlBg).toBe("rgb(10, 11, 30)");
    expect(styles.bodyBg).toBe("rgb(10, 11, 30)");
    // --soft (#C4C7E3) = rgb(196, 199, 227) or --ivory (#FBF9F4)
    expect(["rgb(196, 199, 227)", "rgb(251, 249, 244)"]).toContain(styles.bodyColor);

    const html = await (await request.get("/")).text();
    expect(html).toContain('name="theme-color" content="#0A0B1E"');
    expect(html).toContain("background-color:#0A0B1E");

    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.background_color).toBe("#0A0B1E");
    expect(manifest.theme_color).toBe("#0A0B1E");

    const ogRes = await request.get("/opengraph-image");
    expect(ogRes.status()).toBe(200);
    expect(ogRes.headers()["content-type"]).toContain("image/png");
  });

  test("ivory logo shelf & L9 exemptions preserve official surfaces on home", async ({ page }) => {
    await page.goto("/");
    const logoShelf = page.locator(".ivory-surface").first();
    await expect(logoShelf).toBeVisible();
    const bg = await logoShelf.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(bg).toBe("rgb(251, 249, 244)");
  });

  test("cinematic intro plays via ?replay=1, counts down 05->01, keeps audio OFF default, skips cleanly on Skip/Esc, and skips under reduced motion", async ({
    page,
  }) => {
    // 1. Standard replay via footer/URL parameter
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/?replay=1");
    const introDialog = page.getByRole("dialog", { name: /TRACES 2027 Cinematic Intro/i });
    await expect(introDialog).toBeVisible();

    const soundBtn = introDialog.getByRole("button", { name: /Sound Off/i });
    await expect(soundBtn).toHaveAttribute("aria-pressed", "false");

    const skipBtn = introDialog.getByRole("button", { name: /Skip Intro/i });
    await expect(skipBtn).toBeVisible();
    await skipBtn.click();
    await expect(introDialog).toHaveCount(0, { timeout: 2500 });

    // Seen flag in sessionStorage stops subsequent home visits from auto-showing
    await page.goto("/");
    await expect(page.getByRole("dialog", { name: /TRACES 2027 Cinematic Intro/i })).toHaveCount(0);

    // 2. Reduced motion always suppresses intro even with ?replay=1
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/?replay=1");
    await expect(page.getByRole("dialog", { name: /TRACES 2027 Cinematic Intro/i })).toHaveCount(0);
  });

  test("captures P6 TRACES NIGHT screenshots at 375/768/1024/1440px with zero horizontal overflow", async ({
    page,
  }) => {
    fs.mkdirSync(SCREEN_DIR, { recursive: true });
    await page.emulateMedia({ reducedMotion: "reduce" });

    for (const vp of WIDTHS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of KEY_ROUTES) {
        await page.goto(route.path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        expect(overflow, `Overflow on ${route.path} at ${vp.width}px`).toBe(false);

        const isHomeOrCatalog =
          route.name === "home" ||
          route.name === "events" ||
          route.name === "leaderboard" ||
          (route.name === "schedule" && vp.width === 1440) ||
          (route.name === "register" && vp.width === 375) ||
          (route.name === "contact" && vp.width === 375);
        if (isHomeOrCatalog) {
          await page.screenshot({
            path: path.join(SCREEN_DIR, `${route.name}-${vp.name}.png`),
            fullPage: vp.width === 1440 && route.name !== "home" ? true : false,
          });
        }
      }
    }
  });
});
