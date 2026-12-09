import { describe, expect, it } from "vitest";
import { siteConfig } from "@/config/site";
import {
  buildBreadcrumbJsonLd,
  buildFestivalEventJsonLd,
  buildOrganizationJsonLd,
} from "../seo";

describe("JSON-LD SEO builders", () => {
  it("builds Organization and Festival JSON-LD from siteConfig", () => {
    const org = buildOrganizationJsonLd();
    expect(org["@type"]).toBe("Organization");
    expect(org.email).toBe(siteConfig.contact.email);

    const fest = buildFestivalEventJsonLd();
    expect(fest["@type"]).toBe("Festival");
    expect(fest.startDate).toBe(siteConfig.dates.startIso);
    expect(fest.endDate).toBe(siteConfig.dates.endIso);
  });

  it("builds BreadcrumbList items with sequential positions", () => {
    const crumbs = buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Events", path: "/events" },
    ]);
    expect(crumbs["@type"]).toBe("BreadcrumbList");
    expect(crumbs.itemListElement).toHaveLength(2);
    expect(crumbs.itemListElement[0]?.position).toBe(1);
    expect(crumbs.itemListElement[1]?.position).toBe(2);
  });
});
