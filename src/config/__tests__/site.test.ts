import { describe, expect, it } from "vitest";
import {
  cleanSocialUrl,
  getVerifiedAccreditations,
  isRegistrationClosed,
  siteConfig,
} from "../site";

describe("siteConfig & helpers", () => {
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

  it("evaluates registration deadline in IST", () => {
    expect(isRegistrationClosed(new Date("2027-01-10T23:59:00+05:30"))).toBe(false);
    expect(isRegistrationClosed(new Date("2027-01-11T00:00:01+05:30"))).toBe(true);
  });
});
