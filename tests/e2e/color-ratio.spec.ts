import path from "node:path";
import { expect, test } from "@playwright/test";

const ROUTES = ["/", "/events", "/schedule", "/register", "/lookup", "/leaderboard"] as const;
const VIEWPORTS = [
  { name: "375", width: 375, height: 812 },
  { name: "1440", width: 1440, height: 900 },
] as const;

const BUCKETS: ReadonlyArray<{ group: "BASE" | "SUPPORT" | "ACCENT"; rgb: readonly [number, number, number] }> = [
  // BASE (60%)
  { group: "BASE", rgb: [11, 5, 5] },   // --night-deep #0B0505
  { group: "BASE", rgb: [15, 8, 8] },   // --night #0F0808
  { group: "BASE", rgb: [30, 13, 16] }, // --surface #1E0D10
  { group: "BASE", rgb: [46, 18, 22] }, // --raised #2E1216
  // SUPPORT (30%)
  { group: "SUPPORT", rgb: [122, 16, 32] },  // --maroon #7A1020
  { group: "SUPPORT", rgb: [246, 231, 200] },// --cream #F6E7C8
  { group: "SUPPORT", rgb: [205, 183, 154] },// --sand #CDB79A
  { group: "SUPPORT", rgb: [154, 134, 112] },// --stone #9A8670
  { group: "SUPPORT", rgb: [140, 115, 88] }, // --border-strong #8C7358
  // ACCENT (10%)
  { group: "ACCENT", rgb: [245, 182, 66] }, // --gold #F5B642
  { group: "ACCENT", rgb: [227, 154, 45] }, // --amber #E39A2D
  { group: "ACCENT", rgb: [179, 32, 47] },  // --maroon-bright #B3202F
  { group: "ACCENT", rgb: [138, 154, 59] }, // --olive #8A9A3B
  { group: "ACCENT", rgb: [232, 90, 107] }, // --rose #E85A6B
  { group: "ACCENT", rgb: [167, 184, 90] }, // --leaf #A7B85A
  { group: "ACCENT", rgb: [79, 182, 176] }, // --teal #4FB6B0
  { group: "ACCENT", rgb: [181, 140, 230] },// --orchid #B58CE6
];

test.describe("60/30/10 Color Ratio Enforcement", () => {
  test("verifies BASE (52-70%), SUPPORT (20-38%), and ACCENT (<=12%) across core routes at 375px & 1440px", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext();
    await context.addInitScript(() => {
      sessionStorage.setItem("traces27_intro_seen_v1", "1");
    });
    const page = await context.newPage();
    const helperPage = await context.newPage();
    await helperPage.setContent("<html><body></body></html>");
    await page.emulateMedia({ reducedMotion: "reduce" });

    const summary: Record<string, Record<string, unknown>> = {};

    for (const route of ROUTES) {
      summary[route] = {};
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`${baseURL}${route}`, { waitUntil: "networkidle" });
        await page.addStyleTag({
          content: "img, video, canvas { visibility: hidden !important; opacity: 0 !important; }",
        });
        await page.waitForTimeout(50);

        const pngBuf = await page.screenshot({ fullPage: true });
        const b64 = pngBuf.toString("base64");
        const metrics = await helperPage.evaluate(async ({ b64, buckets }) => {
          const img = new Image();
          img.src = `data:image/png;base64,${b64}`;
          await new Promise((res, rej) => {
            img.onload = res;
            img.onerror = rej;
          });
          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext("2d")!;
          ctx.drawImage(img, 0, 0);
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          const counts = { BASE: 0, SUPPORT: 0, ACCENT: 0, OTHER: 0 };
          const total = canvas.width * canvas.height;
          for (let i = 0; i < data.length; i += 4) {
            const r = data[i] ?? 0;
            const g = data[i + 1] ?? 0;
            const b = data[i + 2] ?? 0;
            let bestDist = Infinity;
            let bestGroup: keyof typeof counts = "OTHER";
            for (const bk of buckets) {
              const dr = r - bk.rgb[0];
              const dg = g - bk.rgb[1];
              const db = b - bk.rgb[2];
              const d = dr * dr + dg * dg + db * db;
              if (d < bestDist) {
                bestDist = d;
                bestGroup = bk.group;
              }
            }
            if (bestDist > 45 * 45) counts.OTHER++;
            else counts[bestGroup]++;
          }
          const pct = (n: number) => Number(((n / total) * 100).toFixed(2));
          return {
            BASE: pct(counts.BASE),
            SUPPORT: pct(counts.SUPPORT),
            ACCENT: pct(counts.ACCENT),
            OTHER: pct(counts.OTHER),
          };
        }, { b64, buckets: BUCKETS });

        summary[route][vp.name] = metrics;
        console.log(
          `[color-ratio] ${route} @ ${vp.name}px -> BASE=${metrics.BASE}% SUPPORT=${metrics.SUPPORT}% ACCENT=${metrics.ACCENT}% OTHER=${metrics.OTHER}%`
        );

        expect.soft(metrics.BASE, `${route} @ ${vp.name}px BASE outside 52-70%`).toBeGreaterThanOrEqual(52);
        expect.soft(metrics.BASE, `${route} @ ${vp.name}px BASE outside 52-70%`).toBeLessThanOrEqual(70);
        expect.soft(metrics.SUPPORT, `${route} @ ${vp.name}px SUPPORT outside 20-38%`).toBeGreaterThanOrEqual(20);
        expect.soft(metrics.SUPPORT, `${route} @ ${vp.name}px SUPPORT outside 20-38%`).toBeLessThanOrEqual(38);
        expect.soft(metrics.ACCENT, `${route} @ ${vp.name}px ACCENT above 12%`).toBeLessThanOrEqual(12);
      }
    }

    await context.close();
    expect(path.basename(process.cwd())).toBeTruthy();
  });
});
