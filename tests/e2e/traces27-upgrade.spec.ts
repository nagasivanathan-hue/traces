import { expect, test } from "@playwright/test";

const VIEWPORTS = [360, 390, 768, 1024, 1280, 1536] as const;

const REGRESSION_ROUTES = [
  "/",
  "/events",
  "/register",
  "/schedule",
  "/explore",
  "/leaderboard",
  "/lookup",
  "/sponsors",
  "/faq",
  "/team",
  "/hospitality",
  "/accommodation",
  "/acknowledgements/music",
  "/acknowledgements/dance",
  "/legal/terms",
  "/legal/refund",
  "/legal/privacy",
  "/legal/code-of-conduct",
];

test.describe("TRACES’27 Full Upgrade E2E, Responsive & API Verification", () => {
  test("Test #22/#3: Public pages render TRACES’27 branding, TCE logo, flat ₹531 ONLY, zero TRACES 2027 & zero ₹79", async ({
    page,
  }) => {
    for (const path of ["/", "/events", "/register", "/faq", "/legal/terms", "/legal/refund"]) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      const bodyText = await page.locator("body").innerText();
      expect(bodyText, `${path} should not contain legacy TRACES 2027`).not.toMatch(/TRACES\s+2027/);
      expect(bodyText, `${path} should not contain ₹79 extra fee`).not.toMatch(/₹\s*79\b|610|689|768|847/);
      expect(bodyText, `${path} should reference TRACES’27`).toContain("TRACES’27");
    }

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator('img[alt*="Thiagarajar College of Engineering"]').first()).toBeVisible();
  });

  test("Test #11 & #12: Events two-tab UI filters across Club/Category/Day/Type & preserves filters + URL params", async ({
    page,
  }) => {
    await page.goto("/events", { waitUntil: "domcontentloaded" });
    const filtersTab = page.getByRole("tab", { name: /Filters/i });
    const resultsTab = page.getByRole("tab", { name: /Results/i });
    await expect(filtersTab).toBeVisible();
    await expect(resultsTab).toBeVisible();

    await filtersTab.click();
    await expect(filtersTab).toHaveAttribute("aria-selected", "true");

    await page.getByLabel("Filter by category").selectOption("music-and-dance");
    await page.getByLabel("Filter by day").selectOption("1");
    await resultsTab.click();
    await expect(resultsTab).toHaveAttribute("aria-selected", "true");

    expect(page.url()).toContain("category=music-and-dance");
    expect(page.url()).toContain("day=1");

    await filtersTab.click();
    await expect(page.getByLabel("Filter by category")).toHaveValue("music-and-dance");
    await expect(page.getByLabel("Filter by day")).toHaveValue("1");
  });

  test("Test #1/#2/#8: Bucket allows adding up to 4 events, persists across reload, and blocks 5th event in UI & API", async ({
    page,
    request,
  }) => {
    await page.goto("/events", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => window.localStorage.removeItem("traces27_reg_bucket_v1"));
    await page.reload({ waitUntil: "domcontentloaded" });

    const addButtons = page.locator("button", { hasText: "Add to bucket" });
    for (let i = 0; i < 4; i += 1) {
      await addButtons.first().click();
    }

    await expect(page.getByTestId("bucket-drawer-trigger")).toContainText("Bucket (4/4)");
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("bucket-drawer-trigger")).toContainText("Bucket (4/4)");

    // 5th add button is replaced by disabled "Bucket Full (4/4)"
    await expect(page.getByRole("button", { name: "Bucket Full (4/4)" }).first()).toBeDisabled();

    // Direct API rejection on >4 events and missing gender and unlisted college
    const res5 = await request.post("/api/registrations/order", {
      data: {
        fullName: "Test Student",
        dob: "2005-04-10",
        gender: "male",
        mobile: "9876543210",
        collegeId: 1,
        department: "CSE",
        yearOfStudy: "3rd Year",
        eventSlugs: ["solo-singing", "group-singing", "dynamix", "tarang", "connect-x"],
        consentAccepted: true,
        consentVersion: "2027-v1",
      },
    });
    expect(res5.status()).toBe(400);

    const resNoGender = await request.post("/api/registrations/order", {
      data: {
        fullName: "Test Student",
        dob: "2005-04-10",
        mobile: "9876543210",
        collegeId: 1,
        department: "CSE",
        yearOfStudy: "3rd Year",
        eventSlugs: ["solo-singing"],
        consentAccepted: true,
        consentVersion: "2027-v1",
      },
    });
    expect(resNoGender.status()).toBe(400);

    const resUnlistedCollege = await request.post("/api/registrations/order", {
      data: {
        fullName: "Test Student",
        dob: "2005-04-10",
        gender: "female",
        mobile: "9876543210",
        collegeId: 9999999,
        department: "CSE",
        yearOfStudy: "3rd Year",
        eventSlugs: ["solo-singing"],
        consentAccepted: true,
        consentVersion: "2027-v1",
      },
    });
    expect(resUnlistedCollege.status()).toBe(400);
  });

  test("Test #14: All event rulebooks return HTTP 200", async ({ request }) => {
    const rulebooks = [
      "/rulebooks/solo-singing.pdf",
      "/rulebooks/group-singing.pdf",
      "/rulebooks/dynamix.pdf",
      "/rulebooks/instrumentals.pdf",
      "/rulebooks/tarang.pdf",
      "/rulebooks/groovex.pdf",
      "/rulebooks/one-man-show.pdf",
      "/rulebooks/unvoiced.pdf",
      "/rulebooks/taletrix-drama.pdf",
      "/rulebooks/face-painting.pdf",
      "/rulebooks/3-pic-story.pdf",
      "/rulebooks/movie-verse.pdf",
      "/rulebooks/wall-painting.pdf",
      "/rulebooks/symmetry.pdf",
      "/rulebooks/frame-by-frame.pdf",
      "/rulebooks/paper-dressing.pdf",
      "/rulebooks/literary-escape-room.pdf",
      "/rulebooks/tamil-sorpor-speech.pdf",
      "/rulebooks/the-word-rush.pdf",
      "/rulebooks/tamil-kavipoma-poetry.pdf",
      "/rulebooks/tamil-natramil-navil.pdf",
      "/rulebooks/tamil-tamilodu-vilayadu.pdf",
      "/rulebooks/think-like-eleven.pdf",
      "/rulebooks/connect-x.pdf",
    ];
    for (const url of rulebooks) {
      const res = await request.get(url);
      expect(res.status(), `${url} should return 200`).toBe(200);
      expect(res.headers()["content-type"]).toContain("application/pdf");
    }
  });

  test("Test #15, #16 & #17: Acknowledgements require ID+DOB auth, Accommodation tel/wa.me work, Team shows 9 unique club reps", async ({
    page,
    request,
  }) => {
    const unauthDownload = await request.get("/api/acknowledgements/download?category=music");
    expect(unauthDownload.status()).toBe(401);

    await page.goto("/acknowledgements/music", { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/Verify Registration ID & Date of Birth/i)).toBeVisible();

    await page.goto("/accommodation", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Nagasivanathan S N" })).toBeVisible();
    await expect(page.locator('a[href="tel:+919003214100"]').first()).toBeVisible();
    await expect(page.locator('a[href="https://wa.me/919003214100"]').first()).toBeVisible();

    await page.goto("/team", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Meet Our Team — Club Representatives")).toBeVisible();
    await expect(page.getByText("9 Clubs")).toBeVisible();
  });

  test("Test #18 & #19: Help Desk chatbot answers grounded queries and opens/closes with Esc", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const trigger = page.getByTestId("helpdesk-trigger");
    await expect(trigger).toBeVisible();
    await trigger.click();

    const panel = page.getByTestId("helpdesk-panel");
    await expect(panel).toBeVisible();

    await page.getByRole("button", { name: "Registration fee & max events?" }).click();
    await expect(panel).toContainText("₹531 ONLY");

    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();

    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("img", { name: /QR code to register for TRACES’27/i })).toBeVisible();
  });

  test("Test #20 & #21: Zero horizontal overflow across 360..1536 px and all regression routes return 200", async ({
    page,
    request,
  }) => {
    for (const route of REGRESSION_ROUTES) {
      const res = await request.get(route);
      expect(res.status(), `${route} should return 200`).toBe(200);
    }

    for (const width of VIEWPORTS) {
      await page.setViewportSize({ width, height: 820 });
      for (const route of ["/", "/events", "/register", "/accommodation", "/team"]) {
        await page.goto(route, { waitUntil: "domcontentloaded" });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        );
        expect(overflow, `Overflow on ${route} at ${width}px`).toBeLessThanOrEqual(2);
      }
    }
  });

  test("Homepage UX overhaul: compact header without desktop hamburger, clickable ticker, all sections & zero floating overlap", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    // Compact single-row header (< 115px total including announcement ticker)
    const headerBox = await page.locator("header").first().boundingBox();
    expect(headerBox).not.toBeNull();
    expect(headerBox!.height).toBeLessThan(115);

    // Desktop hamburger must NOT be visible
    await expect(page.getByRole("button", { name: "Open navigation menu" })).toBeHidden();

    // Announcement ticker has clickable links
    const tickerLinks = page.locator('[aria-label="Official festival announcements"] a');
    expect(await tickerLinks.count()).toBeGreaterThanOrEqual(4);

    // All core homepage sections present
    for (const heading of [
      "Countdown to Inauguration",
      "Featured Competitions",
      "Explore Events by Club",
      "Participating Colleges",
      "Campus & Stage Exploration",
      "Leaderboard Preview",
      "Meet Our Team",
      "Accommodation & Stay Support",
      "Frequently Asked Questions",
    ]) {
      await expect(page.getByText(heading).first()).toBeVisible();
    }

    await expect(page.getByRole("link", { name: "REGISTER NOW" }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "EXPLORE EVENTS" }).first()).toBeVisible();

    await page.screenshot({
      path: "C:/Users/ELCOT/.gemini/antigravity/brain/c277e8fb-22c5-44c0-a053-0c90e83e4e1a/scratch/home-desktop.png",
      fullPage: false,
    });

    // Mobile 360px check: hamburger visible, mobile dock & Help Desk trigger do NOT overlap
    await page.setViewportSize({ width: 360, height: 780 });
    await expect(page.getByRole("button", { name: "Open navigation menu" })).toBeVisible();

    const mobileDockBox = await page
      .getByRole("navigation", { name: "Mobile quick fest bar" })
      .boundingBox();
    const helpDeskBox = await page.getByTestId("helpdesk-trigger").boundingBox();
    expect(mobileDockBox).not.toBeNull();
    expect(helpDeskBox).not.toBeNull();
    // Help Desk sits cleanly ABOVE mobile bottom dock
    expect(helpDeskBox!.y + helpDeskBox!.height).toBeLessThanOrEqual(mobileDockBox!.y);

    await page.screenshot({
      path: "C:/Users/ELCOT/.gemini/antigravity/brain/c277e8fb-22c5-44c0-a053-0c90e83e4e1a/scratch/home-mobile.png",
      fullPage: false,
    });
  });
});
