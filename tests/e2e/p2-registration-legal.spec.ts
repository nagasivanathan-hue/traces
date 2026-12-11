import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const SCREEN_DIR = path.resolve(process.cwd(), "docs", "screens", "p2");

const VIEWPORTS = [
  { name: "375", width: 375, height: 812 },
  { name: "768", width: 768, height: 1024 },
  { name: "1024", width: 1024, height: 768 },
  { name: "1440", width: 1440, height: 900 },
] as const;

test.describe("P2 Registration, Plain-Text Pricing, Legal Pages & Gateway Safety", () => {
  test("shows plain-text pricing without any FeeCalculator widget and renders static FAQ table", async ({
    page,
  }) => {
    const feeLine = "₹531 for up to 4 events. Each additional event is just ₹79.";

    for (const route of ["/", "/faq", "/register"]) {
      await page.goto(route);
      await expect(page.getByTestId("fee-calculator")).toHaveCount(0);
      await expect(page.getByText(feeLine).first()).toBeVisible();
    }

    await page.goto("/faq");
    const feeQuestion = page.getByRole("button", { name: /registration fee|how much does it cost/i }).first();
    await expect(feeQuestion).toBeVisible();
    if ((await feeQuestion.getAttribute("aria-expanded")) !== "true") {
      await feeQuestion.click();
    }

    const table = page.getByTestId("faq-fee-table");
    await expect(table).toBeVisible();
    await expect(table).toContainText("4 events or fewer");
    await expect(table).toContainText("₹531");
    await expect(table).toContainText("5 events");
    await expect(table).toContainText("₹610");
    await expect(table).toContainText("6 events");
    await expect(table).toContainText("₹689");
    await expect(table).toContainText("7 events");
    await expect(table).toContainText("₹768");
    await expect(table).toContainText("8 events");
    await expect(table).toContainText("₹847");
  });

  test("serves gateway-required legal pages and footer links", async ({ page }) => {
    await page.goto("/");
    const footer = page.locator("footer");
    await expect(footer.getByRole("link", { name: /terms/i })).toHaveAttribute("href", "/legal/terms");
    await expect(footer.getByRole("link", { name: /privacy/i })).toHaveAttribute("href", "/legal/privacy");
    await expect(footer.getByRole("link", { name: /refund/i })).toHaveAttribute("href", "/legal/refund");

    for (const route of ["/legal/terms", "/legal/privacy", "/legal/refund"]) {
      const res = await page.goto(route);
      expect(res?.status()).toBe(200);
      await expect(page.getByText(/owner-reviewed template/i).first()).toBeVisible();
    }

    await page.goto("/contact");
    await expect(page.getByText("+91 90032 14100").first()).toBeVisible();
  });

  test("fails closed on unverified payment orders, verification, webhooks, and retired POST /api/registrations", async ({
    request,
  }) => {
    const retiredRes = await request.post("/api/registrations", { data: {} });
    expect(retiredRes.status()).toBe(410);

    const badOrderRes = await request.post("/api/registrations/order", { data: {} });
    expect([400, 403]).toContain(badOrderRes.status());

    const badVerifyRes = await request.post("/api/registrations/verify", {
      data: {
        razorpay_order_id: "order_fake",
        razorpay_payment_id: "pay_fake",
        razorpay_signature: "bad_sig",
      },
    });
    expect([400, 403]).toContain(badVerifyRes.status());

    const badWebhookRes = await request.post("/api/webhooks/razorpay", {
      headers: { "content-type": "application/json" },
      data: JSON.stringify({ event: "payment.captured" }),
    });
    expect([400, 401, 503]).toContain(badWebhookRes.status());
  });

  test("captures P2 verification screenshots across 375, 768, 1024, and 1440px", async ({
    page,
  }) => {
    fs.mkdirSync(SCREEN_DIR, { recursive: true });

    const targets = [
      { slug: "home", route: "/" },
      { slug: "faq", route: "/faq" },
      { slug: "register", route: "/register" },
      { slug: "legal-refund", route: "/legal/refund" },
    ] as const;

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const target of targets) {
        await page.goto(target.route, { waitUntil: "networkidle" });
        if (target.slug === "faq") {
          const feeBtn = page
            .getByRole("button", { name: /registration fee|how much does it cost/i })
            .first();
          if ((await feeBtn.getAttribute("aria-expanded")) !== "true") {
            await feeBtn.click();
          }
        }
        await page.screenshot({
          path: path.join(SCREEN_DIR, `${target.slug}-${vp.name}.png`),
          fullPage: false,
        });
      }
    }
  });
});
