import { afterEach, describe, expect, it, vi } from "vitest";
import { getFeatureFlags } from "@/lib/flags";
import { resetEnvCache } from "@/lib/env";
import {
  cleanSocialUrl,
  formatCategoryList,
  getVerifiedAccreditations,
  isRegistrationClosed,
  siteConfig,
} from "../site";

describe("siteConfig & helpers", () => {
  afterEach(() => {
    vi.useRealTimers();
    delete process.env.MAINTENANCE_MODE;
    delete process.env.REGISTRATION_DEADLINE_OVERRIDE;
    delete process.env.REGISTRATION_DEADLINE_AT;
    delete process.env.PARTICIPANTS_SECTION_MIN;
    resetEnvCache();
  });

  it("strips tracking query parameters and hashes from social URLs", () => {
    expect(
      cleanSocialUrl("https://www.instagram.com/tracescultural/?igsh=abc123&utm_source=ig")
    ).toBe("https://www.instagram.com/tracescultural");
  });

  it("keeps all unverified accreditations hidden by default", () => {
    expect(siteConfig.accreditations.length).toBeGreaterThan(0);
    expect(getVerifiedAccreditations()).toEqual([]);
  });

  it("keeps WhatsApp disabled until owner confirms", () => {
    expect(siteConfig.contact.whatsapp.enabled).toBe(false);
  });

  it("evaluates registration deadline accurately in IST and UTC equivalents", () => {
    expect(isRegistrationClosed(new Date("2027-01-15T23:59:59+05:30"))).toBe(false);
    expect(isRegistrationClosed(new Date("2027-01-16T00:00:00+05:30"))).toBe(true);
    // Equivalent UTC instant for 2027-01-15 23:59:59 IST is 18:29:59Z
    expect(isRegistrationClosed(new Date("2027-01-15T18:29:59Z"))).toBe(false);
    expect(isRegistrationClosed(new Date("2027-01-15T18:30:00Z"))).toBe(true);
  });

  it("responds to mocked system clock across the registration deadline", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-15T18:00:00Z"));
    expect(isRegistrationClosed()).toBe(false);

    vi.setSystemTime(new Date("2027-01-15T19:00:00Z"));
    expect(isRegistrationClosed()).toBe(true);
  });

  it("enables maintenanceMode flag when MAINTENANCE_MODE=true", () => {
    process.env.MAINTENANCE_MODE = "true";
    resetEnvCache();
    expect(getFeatureFlags().maintenanceMode).toBe(true);
  });

  it("respects REGISTRATION_DEADLINE_OVERRIDE open and closed overrides", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-11T10:00:00Z"));
    process.env.REGISTRATION_DEADLINE_OVERRIDE = "closed";
    expect(isRegistrationClosed()).toBe(true);

    vi.setSystemTime(new Date("2027-01-20T10:00:00Z"));
    process.env.REGISTRATION_DEADLINE_OVERRIDE = "open";
    expect(isRegistrationClosed()).toBe(false);

    process.env.REGISTRATION_DEADLINE_OVERRIDE = "auto";
    expect(isRegistrationClosed()).toBe(true);
  });

  it("reads single REGISTRATION_DEADLINE_AT override consistently in IST and generates category copy dynamically", () => {
    process.env.REGISTRATION_DEADLINE_AT = "2027-01-10T23:59:59+05:30";
    resetEnvCache();
    expect(siteConfig.registrationDeadline.iso).toBe("2027-01-10T23:59:59+05:30");
    expect(siteConfig.registrationDeadline.display).toBe("JAN 10, 2027");
    expect(isRegistrationClosed(new Date("2027-01-10T18:29:59Z"))).toBe(false);
    expect(isRegistrationClosed(new Date("2027-01-10T18:30:00Z"))).toBe(true);

    const catCopy = formatCategoryList();
    expect(catCopy).toContain("Music & Dance");
    expect(catCopy).toContain("Other Competitions");
    expect(catCopy.toLowerCase()).not.toContain("strategy");

    // Unverified FAQ policies stay gated until owner confirms
    expect(siteConfig.faqPolicies.openAcrossIndia.verified).toBe(false);
    expect(siteConfig.faqPolicies.collegeIdRequired.verified).toBe(false);
    expect(siteConfig.faqPolicies.checkInTimePlace.verified).toBe(false);
  });
});
