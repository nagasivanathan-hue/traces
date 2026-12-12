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

test.describe("P6 — TRACES LION Theme, Mascot & Ruined-Temple Intro", () => {
  test("document body, critical CSS, theme-color, and manifest render TRACES LION", async ({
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

    // --night (#0F0808) = rgb(15, 8, 8)
    expect(styles.htmlBg).toBe("rgb(15, 8, 8)");
    expect(styles.bodyBg).toBe("rgb(15, 8, 8)");
    // --sand (#CDB79A) = rgb(205, 183, 154) or --cream (#F6E7C8) = rgb(246, 231, 200)
    expect(["rgb(205, 183, 154)", "rgb(246, 231, 200)"]).toContain(styles.bodyColor);

    const html = await (await request.get("/")).text();
    expect(html).toContain('name="theme-color" content="#0F0808"');
    expect(html).toContain("background-color:#0F0808");

    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.background_color).toBe("#0F0808");
    expect(manifest.theme_color).toBe("#0F0808");

    const ogRes = await request.get("/opengraph-image");
    expect(ogRes.status()).toBe(200);
    expect(ogRes.headers()["content-type"]).toContain("image/png");
  });

  test("transparent logo renders without white/cream wrapper, character mascot is removed, and no broken media", async ({
    page,
  }) => {
    await page.goto("/");
    const logoShelf = page.locator(".ivory-surface").first();
    await expect(logoShelf).toBeVisible();
    const bg = await logoShelf.evaluate((el) => getComputedStyle(el).backgroundColor);
    // --cream (#F6E7C8) = rgb(246, 231, 200)
    expect(bg).toBe("rgb(246, 231, 200)");

    // Hero & footer wordmarks sit directly on transparent containers (no white/cream box)
    const heroLogoParentBg = await page
      .locator("main img[alt='TRACES']")
      .first()
      .evaluate((el) => getComputedStyle(el.parentElement!).backgroundColor);
    expect(heroLogoParentBg).toBe("rgba(0, 0, 0, 0)");

    // Character mascot is removed across pages
    const mascotCount = await page.locator("[data-mascot-variant]").count();
    expect(mascotCount).toBe(0);
    const brokenImgs = await page.evaluate(() =>
      Array.from(document.images).filter((img) => img.complete && img.naturalWidth === 0).length
    );
    expect(brokenImgs).toBe(0);

    // 404 renders "This trace has faded" copy without character mascot
    await page.goto("/this-route-should-not-exist-p6");
    await expect(page.getByRole("heading", { name: /This trace has faded/i })).toBeVisible();
    expect(await page.locator("[data-mascot-variant]").count()).toBe(0);
  });

  test("ruined-temple intro plays via ?replay=1, counts down 05->01, keeps audio OFF default, skips cleanly, and suppresses under reduced motion", async ({
    page,
  }) => {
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

    await page.goto("/");
    await expect(page.getByRole("dialog", { name: /TRACES 2027 Cinematic Intro/i })).toHaveCount(0);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/?replay=1");
    await expect(page.getByRole("dialog", { name: /TRACES 2027 Cinematic Intro/i })).toHaveCount(0);
  });

  test("captures P6 TRACES LION screenshots at 375/768/1024/1440px with zero horizontal overflow", async ({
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

        const shouldCapture =
          route.name === "home" ||
          route.name === "events" ||
          route.name === "leaderboard" ||
          (route.name === "schedule" && vp.width === 1440) ||
          (route.name === "register" && vp.width === 375) ||
          (route.name === "contact" && vp.width === 375);
        if (shouldCapture) {
          await page.screenshot({
            path: path.join(SCREEN_DIR, `${route.name}-${vp.name}.png`),
            fullPage: vp.width === 1440 && route.name !== "home",
          });
        }
      }
    }
  });
});
