import type { Metadata } from "next";
import { BASE_FEE_PAISE } from "@/config/pricing";
import { isRegistrationClosed, siteConfig } from "@/config/site";
import type { EventItem } from "@/data/events";

export function buildPageMetadata({
  title,
  description,
  path,
  useDefaultTitle = false,
}: {
  title: string;
  description: string;
  path: string;
  useDefaultTitle?: boolean;
}): Metadata {
  const normalizedPath = path === "/" ? "/" : path.replace(/\/$/, "");
  return {
    ...(useDefaultTitle ? {} : { title }),
    description,
    alternates: {
      canonical: normalizedPath,
    },
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: `${siteConfig.name} 2027`,
      title: useDefaultTitle ? title : `${title} | ${siteConfig.name} 2027`,
      description,
      url: normalizedPath,
    },
    twitter: {
      card: "summary_large_image",
      title: useDefaultTitle ? title : `${title} | ${siteConfig.name} 2027`,
      description,
    },
  };
}

export function buildOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: `${siteConfig.presentedBy} — ${siteConfig.college}`,
    url: siteConfig.urls.site,
    email: siteConfig.contact.email,
    sameAs: [siteConfig.contact.instagram.url],
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: siteConfig.contact.enquiryPhone.e164,
        email: siteConfig.contact.email,
        contactType: "customer support",
        areaServed: "IN",
        availableLanguage: ["English", "Tamil"],
      },
    ],
  };
}

export function buildFestivalEventJsonLd(now: Date = new Date()) {
  const closed = isRegistrationClosed(now);
  const lowPriceInr = Math.round(BASE_FEE_PAISE / 100);
  return {
    "@context": "https://schema.org",
    "@type": "Festival",
    name: `${siteConfig.name} 2027 — ${siteConfig.descriptor}`,
    description: `${siteConfig.presentedBy} presents ${siteConfig.name} (${siteConfig.subtitle}) at ${siteConfig.venueFull}.`,
    startDate: siteConfig.dates.startIso,
    endDate: siteConfig.dates.endIso,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    location: {
      "@type": "Place",
      name: siteConfig.college,
      address: {
        "@type": "PostalAddress",
        addressLocality: "Madurai",
        addressRegion: "TN",
        addressCountry: "IN",
      },
    },
    organizer: {
      "@type": "Organization",
      name: siteConfig.presentedBy,
      url: siteConfig.urls.site,
    },
    offers: {
      "@type": "Offer",
      price: lowPriceInr,
      lowPrice: lowPriceInr,
      priceCurrency: "INR",
      availability: closed ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
      validThrough: siteConfig.registrationDeadline.iso,
      url: siteConfig.urls.registration,
    },
  };
}

export function buildSingleEventJsonLd(event: EventItem, now: Date = new Date()) {
  const closed = isRegistrationClosed(now);
  const lowPriceInr = Math.round(BASE_FEE_PAISE / 100);
  const start =
    event.startIso ??
    (event.day === 1 ? "2027-01-23T09:00:00+05:30" : "2027-01-24T09:00:00+05:30");
  const end =
    event.endIso ??
    (event.day === 1 ? "2027-01-23T18:00:00+05:30" : "2027-01-24T18:00:00+05:30");

  const base: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: `${event.title} — ${siteConfig.name} 2027`,
    description: event.description,
    startDate: start,
    endDate: end,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: event.venue ? `${event.venue}, ${siteConfig.college}` : siteConfig.college,
      address: {
        "@type": "PostalAddress",
        addressLocality: "Madurai",
        addressRegion: "TN",
        addressCountry: "IN",
      },
    },
  };

  base.offers = {
    "@type": "Offer",
    price: lowPriceInr,
    lowPrice: lowPriceInr,
    priceCurrency: "INR",
    availability: closed ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
    validThrough: siteConfig.registrationDeadline.iso,
    url: siteConfig.urls.registration,
  };

  return base;
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  const base = siteConfig.urls.site.replace(/\/$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${base}${item.path}`,
    })),
  };
}
