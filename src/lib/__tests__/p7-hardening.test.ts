import { afterEach, describe, expect, it, vi } from "vitest";
import { isRegistrationClosed, siteConfig } from "@/config/site";
import { computeRetentionCutoff, isRetentionWindowExpired } from "@/lib/dpdp";
import { isLiveModeActive } from "@/lib/flags";
import { buildFestivalEventJsonLd, buildOrganizationJsonLd, buildSingleEventJsonLd } from "@/lib/seo";
import { eventsData } from "@/data/events";
import { computeCountdown } from "@/components/ui/Countdown";

describe("P7 Deadline, Non-IST Timezone, SEO Offer & DPDP Retention Hardening", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("enforces exact 10 Jan 2027 23:59:59 IST registration cutoff regardless of system TZ", () => {
    // 23:59:58 IST = 18:29:58 UTC on 2027-01-10
    const oneSecondBefore = new Date("2027-01-10T18:29:58Z");
    // 00:00:01 IST (Jan 11) = 18:30:01 UTC on 2027-01-10
    const oneSecondAfter = new Date("2027-01-10T18:30:01Z");

    expect(isRegistrationClosed(oneSecondBefore)).toBe(false);
    expect(isRegistrationClosed(oneSecondAfter)).toBe(true);
  });

  it("activates live fest mode automatically on 23-24 Jan 2027 IST and derives live countdown state", () => {
    const beforeFest = new Date("2027-01-23T00:00:00Z"); // 05:30 IST (before 06:00 start)
    const day1Morning = new Date("2027-01-23T02:00:00Z"); // 07:30 IST
    const day2Night = new Date("2027-01-24T17:00:00Z"); // 22:30 IST
    const afterFest = new Date("2027-01-24T18:31:00Z"); // 25 Jan 00:01 IST

    expect(isLiveModeActive("auto", beforeFest)).toBe(false);
    expect(isLiveModeActive("auto", day1Morning)).toBe(true);
    expect(isLiveModeActive("auto", day2Night)).toBe(true);
    expect(isLiveModeActive("auto", afterFest)).toBe(false);

    const liveCountdown = computeCountdown(
      "2027-01-23T08:30:00+05:30",
      new Date("2027-01-23T10:00:00+05:30").getTime(),
      "2027-01-24T20:00:00+05:30"
    );
    expect(liveCountdown.isLive).toBe(true);
  });

  it("builds Festival & Event JSON-LD with pricing.ts Offer and dynamic deadline availability", () => {
    const beforeDeadline = new Date("2027-01-05T10:00:00+05:30");
    const afterDeadline = new Date("2027-01-15T10:00:00+05:30");

    const openFest = buildFestivalEventJsonLd(beforeDeadline);
    expect(openFest.offers).toMatchObject({
      "@type": "Offer",
      price: 531,
      lowPrice: 531,
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
    });

    const closedFest = buildFestivalEventJsonLd(afterDeadline);
    expect(closedFest.offers).toMatchObject({
      priceCurrency: "INR",
      lowPrice: 531,
      availability: "https://schema.org/SoldOut",
    });

    const single = buildSingleEventJsonLd(eventsData[0]!, afterDeadline);
    expect(single.offers).toMatchObject({
      priceCurrency: "INR",
      lowPrice: 531,
      availability: "https://schema.org/SoldOut",
    });

    const org = buildOrganizationJsonLd();
    expect(org.contactPoint[0]).toMatchObject({
      telephone: siteConfig.contact.enquiryPhone.e164,
      areaServed: "IN",
      availableLanguage: ["English", "Tamil"],
    });
  });

  it("computes DPDP 90-day post-festival retention cutoff accurately", () => {
    const cutoff = computeRetentionCutoff(90, "2027-01-24T20:00:00+05:30");
    // 2027-01-24 + 90 days (Jan has 7 rem, Feb 28, Mar 31 = 66, Apr 24)
    expect(cutoff.toISOString().startsWith("2027-04-24")).toBe(true);

    expect(isRetentionWindowExpired(new Date("2027-04-20T00:00:00Z"), 90)).toBe(false);
    expect(isRetentionWindowExpired(new Date("2027-04-26T00:00:00Z"), 90)).toBe(true);
  });
});
