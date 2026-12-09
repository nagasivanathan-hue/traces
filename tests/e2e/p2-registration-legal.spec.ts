import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const SCREEN_DIR = path.join(process.cwd(), "docs", "screens", "p2");
const WIDTHS = [375, 768, 1024, 1440] as const;

test.describe("P2 Registration, Tiered Fee Calculator, Legal Pages & Gateway Safety", () => {
  test("FeeCalculator updates tiered pricing accurately on /faq and /register", async ({
    page,
  }) => {
    for (const route of ["/faq", "/register"]) {
      await page.goto(route);
      const calc = page.getByTestId("fee-calculator").first();
      await expect(calc).toBeVisible();
      await expect(calc.getByTestId("fee-calc-total")).toContainText("₹531");

      const inc = calc.getByRole("button", { name: /increase number of events/i });
      for (let i = 0; i < 4; i += 1) {
        await inc.click();
      }
      await expect(calc.getByTestId("fee-calc-count")).toContainText("5 events");
      await expect(calc.getByTestId("fee-calc-total")).toContainText("₹610");
    }
  });

  test("Legal policy pages (/legal/terms, /legal/privacy, /legal/refund) load with owner-reviewed notices", async ({
    page,
  }) => {
    for (const route of [
      { path: "/legal/terms", heading: "Terms of Participation" },
      { path: "/legal/privacy", heading: "Privacy Notice" },
      { path: "/legal/refund", heading: "Refund & Cancellation Policy" },
    ]) {
      await page.goto(route.path);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(route.heading);
      await expect(page.getByText(/Owner-Reviewed Template/i)).toBeVisible();
    }
  });

  test("Payment order and webhook endpoints fail closed cleanly without credentials or valid signatures", async ({
    request,
  }) => {
    // Missing/empty event list fails validation (400)
    const invalidOrder = await request.post("/api/registrations/order", {
      data: { eventSlugs: [] },
    });
    expect(invalidOrder.status()).toBe(400);

    // Unconfigured Razorpay webhook rejects missing/invalid signature (401)
    const badWebhook = await request.post("/api/webhooks/razorpay", {
      data: { event: "payment.captured" },
      headers: { "x-razorpay-signature": "forged_signature" },
    });
    expect(badWebhook.status()).toBe(401);
  });

  test("captures 375/768/1024/1440px P2 verification screenshots with zero horizontal overflow", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    fs.mkdirSync(SCREEN_DIR, { recursive: true });
    for (const route of [
      { name: "home", path: "/" },
      { name: "faq", path: "/faq" },
      { name: "register", path: "/register" },
      { name: "legal-refund", path: "/legal/refund" },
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
