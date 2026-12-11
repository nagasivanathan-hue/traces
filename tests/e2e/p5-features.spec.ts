import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const P5_SCREEN_DIR = path.join(process.cwd(), "docs", "screens", "p5");

const BREAKPOINTS = [
  { name: "375", width: 375, height: 812 },
  { name: "768", width: 768, height: 1024 },
  { name: "1024", width: 1024, height: 768 },
  { name: "1440", width: 1440, height: 900 },
];

test.describe("P5 — Leaderboard, Results, Live Mode & Offline Scanner Gates", () => {
  test("leaderboard and results render honest empty states without fake standings when no results are published", async ({
    page,
  }) => {
    await page.goto("/leaderboard");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Leaderboard");
    await expect(
      page.getByRole("heading", { name: /Overall college standings coming soon/i })
    ).toBeVisible();

    await page.goto("/results");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Official Results");
    await expect(
      page.getByRole("heading", { name: /Results will publish live during TRACES 2027/i })
    ).toBeVisible();
  });

  test("points-config, results mutations, scanner roster, and verify reject unauthenticated requests (fail-closed)", async ({
    request,
  }) => {
    const pcGet = await request.get("/api/admin/points-config");
    expect([401, 403]).toContain(pcGet.status());

    const pcPatch = await request.patch("/api/admin/points-config", {
      data: { tiers: [{ position: 1, label: "Winner", points: 10 }] },
    });
    expect([401, 403]).toContain(pcPatch.status());

    const resPost = await request.post("/api/admin/results", {
      data: {
        eventSlug: "solo-singing",
        participantOrTeam: "Fake Winner",
        position: 1,
        awardCategory: "Winner",
      },
    });
    expect([401, 403]).toContain(resPost.status());

    const rosterGet = await request.get("/api/scanner/roster");
    expect([401, 403]).toContain(rosterGet.status());

    const verifyPost = await request.post("/api/scanner/verify", {
      data: { participantCode: "TRACESTONE_27_12345678", checkType: "campus_gate" },
    });
    expect([401, 403]).toContain(verifyPost.status());
  });

  test("captures 375/768/1024/1440px screenshots for P5 routes with zero horizontal overflow", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    fs.mkdirSync(P5_SCREEN_DIR, { recursive: true });

    for (const item of [
      { slug: "leaderboard", route: "/leaderboard" },
      { slug: "results", route: "/results" },
      { slug: "scanner", route: "/admin/scanner" },
      { slug: "home", route: "/" },
    ]) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(item.route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      for (const vp of BREAKPOINTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        expect(overflow, `Overflow on ${item.route} at ${vp.width}px`).toBe(false);

        await page.screenshot({
          path: path.join(P5_SCREEN_DIR, `${item.slug}-${vp.name}.png`),
          fullPage: true,
        });
      }
    }
  });
});
