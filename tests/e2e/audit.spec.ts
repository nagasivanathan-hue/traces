import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { siteConfig } from "../../src/config/site";

const AUDIT_SCREEN_DIR = path.join(process.cwd(), "docs", "screens", "audit");
const BREAKPOINTS = [
  { name: "375", width: 375, height: 812 },
  { name: "768", width: 768, height: 1024 },
  { name: "1024", width: 1024, height: 768 },
  { name: "1440", width: 1440, height: 900 },
];

test.describe("Audit Verification — SEO, Viewport, Nonce CSP, Contacts & Timezone", () => {
  test("SSR HTML (JS disabled / curl equivalent) contains full content, OG/Twitter, canonical, JSON-LD, and icons", async ({
    request,
  }) => {
    const res = await request.get("/");
    expect(res.status()).toBe(200);
    const html = await res.text();

    // Real content in initial HTML (never blocked behind loading skeleton)
    expect(html).toContain(siteConfig.descriptor);
    expect(html).not.toContain('template id="B:0"');

    // Viewport allows pinch-zoom
    expect(html).toContain('name="viewport"');
    expect(html).toContain("width=device-width, initial-scale=1");
    expect(html).not.toContain("maximum-scale");
    expect(html).not.toContain("user-scalable=no");

    // Theme-color, canonical, OG & Twitter
    expect(html).toContain('name="theme-color" content="#0F0808"');
    expect(html).toContain('rel="canonical"');
    expect(html).toContain('property="og:title"');
    expect(html).toContain('property="og:image"');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');

    // JSON-LD Organization + Festival
    expect(html).toContain('"@type":"Organization"');
    expect(html).toContain('"@type":"Festival"');
    expect(html).toContain(siteConfig.contact.enquiryPhone.e164);
    expect(html).toContain(siteConfig.contact.email);
    expect(html).toContain(siteConfig.contact.instagram.url);

    // Nonce CSP header (no unsafe-inline in script-src)
    const csp = res.headers()["content-security-policy"] ?? "";
    expect(csp).toContain("'nonce-");
    expect(csp).toContain("'strict-dynamic'");
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);

    // Assets & OG endpoints return 200
    for (const assetPath of [
      "/opengraph-image",
      "/events/opengraph-image",
      "/events/music-and-dance/opengraph-image",
      "/manifest.webmanifest",
      "/favicon.svg",
      "/favicon-16x16.png",
      "/favicon-32x32.png",
      "/favicon.ico",
      "/apple-touch-icon.png",
      "/icons/icon-192.png",
      "/icons/icon-512.png",
      "/icons/icon-512-maskable.png",
      "/robots.txt",
      "/sitemap.xml",
    ]) {
      const assetRes = await request.get(assetPath);
      expect(assetRes.status(), `Asset ${assetPath} should return 200`).toBe(200);
    }
  });

  test("200% text zoom, 4 breakpoints screenshots, and zero CSP errors", async ({ page }) => {
    fs.mkdirSync(AUDIT_SCREEN_DIR, { recursive: true });
    const cspErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error" && msg.text().toLowerCase().includes("content security policy")) {
        cspErrors.push(msg.text());
      }
    });

    for (const vp of BREAKPOINTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        siteConfig.descriptor
      );

      await page.screenshot({
        path: path.join(AUDIT_SCREEN_DIR, `home-${vp.name}.png`),
        fullPage: true,
      });

      const overflowNormal = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflowNormal, `Overflow at ${vp.width}px`).toBe(false);
    }

    // Verify 200% text zoom at 375px and 1440px causes zero horizontal overflow
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      const overflowInfo = await page.evaluate(() => {
        const vw = window.innerWidth;
        const offending = Array.from(document.querySelectorAll("*"))
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && (r.right > vw || r.left < 0 || el.scrollWidth > vw);
          })
          .slice(0, 6)
          .map((el) => `${el.tagName}.${String(el.className).slice(0, 30)}(r:${el.getBoundingClientRect().right.toFixed(1)},sw:${el.scrollWidth})`);
        return {
          overflow: document.documentElement.scrollWidth > vw,
          sw: document.documentElement.scrollWidth,
          vw,
          offending,
        };
      });
      expect(
        overflowInfo.overflow,
        `200% zoom at ${width}px (sw=${overflowInfo.sw}, vw=${overflowInfo.vw}): ${overflowInfo.offending.join(", ")}`
      ).toBe(false);
    }

    expect(cspErrors).toEqual([]);
  });

  test("contact surfaces (tel, mailto, Instagram) verify at 375px and 1440px and WhatsApp stays hidden", async ({
    page,
  }) => {
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");

      const telLinks = page.locator(`a[href="${siteConfig.contact.enquiryPhone.tel}"]`);
      expect(await telLinks.count()).toBeGreaterThan(0);
      await expect(telLinks.first()).toBeVisible();

      const mailLinks = page.locator(`a[href^="mailto:${siteConfig.contact.email}"]`);
      await expect(mailLinks.first()).toBeVisible();
      expect(await mailLinks.count()).toBeGreaterThan(0);

      const igLinks = page.locator(`a[href="${siteConfig.contact.instagram.url}"]`);
      await expect(igLinks.first()).toBeVisible();
      expect(await igLinks.count()).toBeGreaterThan(0);

      // WhatsApp stays hidden while contact.whatsapp.enabled === false
      await expect(page.locator('a[href*="wa.me"]')).toHaveCount(0);
    }
  });

  test("schedule Day 2 tab switches via direct click", async ({ page }) => {
    await page.goto("/schedule");
    const day2Tab = page.getByRole("tab", { name: /Day 2/i });
    await day2Tab.click();
    await expect(day2Tab).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Instrumentals")).toBeVisible();
  });

  test.describe("non-IST browser timezone (America/New_York)", () => {
    test.use({ timezoneId: "America/New_York" });

    test("renders countdown and schedule cleanly in non-IST timezone", async ({ page }) => {
      await page.goto("/");
      await expect(page.getByLabel("Countdown to TRACES 2027")).toBeVisible();
      await page.goto("/schedule");
      await expect(page.getByText("Registration & Check-in")).toBeVisible();
    });
  });

  test("HighlightsCarousel supports pause/resume toggle and keyboard ArrowRight navigation", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      sessionStorage.setItem("traces27_intro_seen_v1", "1");
    });
    await page.goto("/");
    const region = page.getByRole("region", { name: "Festival highlights" });
    await expect(region).toBeVisible();

    const pauseBtn = region.getByRole("button", { name: /Pause highlights rotation/i });
    await pauseBtn.click();
    await expect(region.getByRole("button", { name: /Resume highlights rotation/i })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    const nextBtn = region.getByRole("button", { name: /Next highlight/i });
    await nextBtn.focus();
    await page.keyboard.press("ArrowRight");
    await expect(region).toContainText("2 / 7");
  });
});
