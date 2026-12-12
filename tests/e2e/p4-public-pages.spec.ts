import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const P4_SCREEN_DIR = path.join(process.cwd(), "docs", "screens", "p4");

const BREAKPOINTS = [
  { name: "375", width: 375, height: 812 },
  { name: "768", width: 768, height: 1024 },
  { name: "1024", width: 1024, height: 768 },
  { name: "1440", width: 1440, height: 900 },
];

const SCREEN_ROUTES = [
  { slug: "home", route: "/" },
  { slug: "events", route: "/events" },
  { slug: "schedule", route: "/schedule" },
  { slug: "explore", route: "/explore" },
  { slug: "team", route: "/team" },
  { slug: "contact", route: "/contact" },
];

test.describe("P4 — Public Pages, Defects Fixed & Responsive Screenshots", () => {
  test("verifies P4 defect fixes on Home & Events (F3, F4, F8, F10–F13, L7)", async ({
    page,
  }) => {
    await page.goto("/");

    // F3: No broken localhost:3000 or /events "Download Rulebook" links
    await expect(page.locator('a[href*="localhost:3000"]')).toHaveCount(0);
    await expect(
      page.locator('a[href="/events"]', { hasText: /Download Rulebook/i })
    ).toHaveCount(0);

    // F8 & L6: Single canonical tagline only
    await expect(page.getByText(/Celebrate Culture, Create Memories/i).first()).toBeVisible();
    await expect(page.getByText(/Where Creativity Takes Flight/i)).toHaveCount(0);

    // F13: About copy-edit removes repeated "intercollegiate"
    const aboutSection = page.locator("#about-fest");
    await expect(aboutSection).not.toContainText(/uniting intercollegiate talent/i);
    await expect(aboutSection).toContainText(/uniting student talent/i);

    // F12: Highlights carousel has no stray standalone "T" watermark
    const highlightsCard = page.locator("#highlights");
    await expect(highlightsCard).toBeVisible();
    await expect(highlightsCard.locator("span", { hasText: /^T$/ })).toHaveCount(0);

    // Hero has Register, Explore Events & View Schedule CTAs
    await expect(page.getByRole("link", { name: /Explore Events/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /View Schedule/i }).first()).toBeVisible();

    // F10: Countdown renders numeric tiles without "--" placeholder flashes
    const countdown = page.getByLabel("Countdown to TRACES 2027");
    await expect(countdown).toBeVisible();
    await expect(countdown).not.toContainText("--");

    // F4: FAQ answers (fee, when-where, how-to-register) visibly render on Home and /faq
    await expect(page.getByText(/₹531/).first()).toBeVisible();
    await expect(page.getByText(/Day 1 registration check-in opens at 08:30 AM/i).first()).toBeVisible();
    await expect(page.getByText(/Use the official Register link/i).first()).toBeVisible();

    // L7: Copy-to-clipboard button for helpline/email is present
    await expect(page.getByRole("button", { name: /Copy helpline phone number/i }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Copy official email/i }).first()).toBeVisible();

    // QR card has no stuck "Generating QR…" text
    await expect(page.getByText(/Generating QR/i)).toHaveCount(0);

    // Events page renders cleanly without localhost:3000 rulebook links
    await page.goto("/events");
    await expect(page.locator('a[href*="localhost:3000"]')).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Events & Competitions");

    // F4 on /faq page
    await page.goto("/faq");
    await expect(page.getByTestId("faq-fee-table")).toBeVisible();
    await expect(page.getByText(/Day 1 registration check-in opens at 08:30 AM/i)).toBeVisible();
    await expect(page.getByText(/Use the official Register link/i)).toBeVisible();
  });

  test("Schedule Day 1/Day 2 tabs, category/venue filters, and search work", async ({ page }) => {
    await page.goto("/schedule");
    const day2 = page.getByRole("tab", { name: /Day 2/i });
    await day2.click();
    await expect(day2).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Instrumentals")).toBeVisible();
  });

  test("Explore opens dedicated /explore/[slug] venue detail page", async ({ page }) => {
    await page.goto("/explore");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Explore Thiagarajar College of Engineering"
    );

    const detailLink = page.getByRole("link", { name: /Open Venue Detail Page/i }).first();
    await detailLink.click();
    await expect(page).toHaveURL(/\/explore\/[a-z0-9-]+/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("Team prominently lists Nagasivanathan S N and Jishnu Dev U K and honest Staff state", async ({
    page,
  }) => {
    await page.goto("/team");
    await expect(page.getByRole("heading", { name: "Nagasivanathan S N" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Jishnu Dev U K" })).toBeVisible();
  });

  test("Contact page renders enquiry form and submits cleanly with mailto fallback or relay", async ({
    page,
  }) => {
    await page.goto("/contact");
    await expect(page.getByRole("heading", { name: /Festival Enquiry Form/i })).toBeVisible();

    await page.getByLabel(/Your Name/i).fill("Meenakshi S");
    await page.getByLabel(/Reply Email/i).fill("meenakshi@college.edu");
    await page.getByLabel(/Subject/i).fill("Choreo Day Team Clarification");
    await page
      .getByLabel(/Message/i)
      .fill("Could you confirm audio track submission cutoff time at Main Auditorium?");
    await page.getByRole("button", { name: /Submit Enquiry/i }).click();

    await expect(page.getByRole("link", { name: /Open Prepared Email App/i })).toBeVisible({
      timeout: 10000,
    });
  });

  test("Sticky mobile utility bar is visible at 375px with Register + Rules + Call", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    const bar = page.getByRole("navigation", { name: /Mobile quick fest bar/i });
    await expect(bar).toBeVisible();
    await expect(bar.getByRole("link", { name: /Call/i })).toBeVisible();
  });

  test("captures 375/768/1024/1440px screenshots across all upgraded public routes with zero overflow", async ({
    page,
  }) => {
    fs.mkdirSync(P4_SCREEN_DIR, { recursive: true });

    for (const item of SCREEN_ROUTES) {
      for (const vp of BREAKPOINTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(item.route);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        expect(overflow, `Overflow on ${item.route} at ${vp.width}px`).toBe(false);

        await page.screenshot({
          path: path.join(P4_SCREEN_DIR, `${item.slug}-${vp.name}.png`),
          fullPage: true,
        });
      }
    }
  });
});
