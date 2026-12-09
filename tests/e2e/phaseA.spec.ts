import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const PUBLIC_ROUTES = [
  { path: "/", heading: "A National Level Cultural Fest" },
  { path: "/events", heading: "Events & Competitions" },
  { path: "/events/music-and-dance", heading: "Music & Dance" },
  { path: "/events/solo-singing", heading: "Solo Singing" },
  { path: "/schedule", heading: "Festival Schedule" },
  { path: "/explore", heading: "Explore Thiagarajar College of Engineering" },
  { path: "/leaderboard", heading: "Leaderboard" },
  { path: "/team", heading: "Our Team" },
  { path: "/hospitality", heading: "Hospitality" },
  { path: "/proshows", heading: "Proshows & Cultural Evenings" },
  { path: "/campus", heading: "Navigate Thiagarajar College of Engineering" },
  { path: "/visit", heading: "Navigate Thiagarajar College of Engineering" },
  { path: "/results", heading: "Official Results" },
  { path: "/about", heading: "About TRACES 2027" },
  { path: "/contact", heading: "Contact TRACES 2027" },
  { path: "/register", heading: "Register for TRACES 2027" },
  { path: "/lookup", heading: "Participant Lookup Portal" },
  { path: "/login", heading: "Sign In to TRACES" },
  { path: "/dashboard", heading: "My TRACES Dashboard" },
  { path: "/dashboard/profile", heading: "My TRACES Dashboard" },
  { path: "/dashboard/events", heading: "My TRACES Dashboard" },
  { path: "/dashboard/schedule", heading: "My TRACES Dashboard" },
  { path: "/dashboard/pass", heading: "My TRACES Dashboard" },
  { path: "/dashboard/achievements", heading: "My TRACES Dashboard" },
  { path: "/college-dashboard", heading: "College Delegation Dashboard" },
  { path: "/portal", heading: "Participant Dashboard" },
  { path: "/admin", heading: "TRACES Organiser Admin" },
  { path: "/admin/scanner", heading: "Event-Wise QR Check-In Scanner" },
  { path: "/faq", heading: "Frequently Asked Questions" },
  { path: "/sponsors", heading: "Sponsors & Partners" },
  { path: "/gallery", heading: "Festival Gallery" },
  { path: "/legal/code-of-conduct", heading: "Code of Conduct" },
  { path: "/legal/privacy", heading: "Privacy Notice" },
  { path: "/legal/terms", heading: "Terms of Participation" },
];

const VIEWPORTS = [
  { name: "375", width: 375, height: 812 },
  { name: "1440", width: 1440, height: 900 },
];

const SCREEN_DIR = path.join(process.cwd(), "docs", "screens", "phase-a");

test.describe("Phase A — Public Site Routes & Accessibility", () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route.path} renders cleanly with zero axe violations`, async ({ page }) => {
      await page.goto(route.path);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(route.heading);

      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations, `Axe violations on ${route.path}`).toEqual([]);
    });
  }

  test("home & events have zero horizontal overflow across mobile and desktop", async ({
    page,
  }) => {
    fs.mkdirSync(SCREEN_DIR, { recursive: true });

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await page.goto("/");
      await expect(page.getByAltText("QR code: SCAN TO REGISTER")).toBeVisible();
      await expect(page.getByAltText("QR code: SCAN FOR RULEBOOK")).toBeVisible();

      const homeOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(homeOverflow, `Home overflow at ${vp.width}px`).toBe(false);

      await page.screenshot({
        path: path.join(SCREEN_DIR, `home-${vp.name}.png`),
        fullPage: true,
      });

      await page.goto("/events");
      const eventsOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(eventsOverflow, `Events overflow at ${vp.width}px`).toBe(false);
    }
  });

  test("mobile navigation drawer opens full-height and closes via Escape", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");

    await page.getByRole("button", { name: "Open navigation menu" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box?.height ?? 0, "Drawer should span full viewport height cleanly").toBeGreaterThanOrEqual(700);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("schedule tabs switch between Day 1 and Day 2", async ({ page }) => {
    await page.goto("/schedule");
    const day2Tab = page.getByRole("tab", { name: /Day 2/i });
    await day2Tab.click();
    await expect(day2Tab).toHaveAttribute("aria-selected", "true");
  });

  test("events sort selector and schedule venue filter update results", async ({ page }) => {
    await page.goto("/events");
    await page.getByLabel("Sort competitions").selectOption("alpha-asc");
    const firstCardHeading = page.locator("main h2").first();
    await expect(firstCardHeading).toBeVisible();

    await page.goto("/schedule");
    await page.getByLabel("Filter schedule by venue").selectOption("KS Auditorium");
    await expect(page.getByText("Solo Singing")).toBeVisible();
  });
});
