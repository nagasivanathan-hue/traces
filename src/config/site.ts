import { BRAND } from "./brand";
import {
  buildFeeShortLine,
  getConfiguredRegistrationFeeInr,
  REGISTRATION_FEE_DISPLAY,
} from "./pricing";

export interface CategoryConfig {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  colorToken: "magenta" | "orange" | "blue" | "teal" | "purple";
  cssVar: string;
  iconName: "music" | "drama" | "palette" | "book-open" | "star";
  tagline: string;
}

export interface SdgConfig {
  number: 4 | 5 | 8;
  title: string;
  cssVar: string;
  statement: string;
}

export interface AccreditationConfig {
  id: string;
  title: string;
  subtitle?: string;
  logo: string;
  verified: boolean;
}

export const REGISTRATION_GLOBAL_DEADLINE_IST = "2027-01-15T23:59:59+05:30";
export const DEFAULT_REGISTRATION_DEADLINE_AT = REGISTRATION_GLOBAL_DEADLINE_IST;
export const QR_REGISTRATION_URL =
  process.env.NEXT_PUBLIC_QR_REGISTRATION_URL?.trim() || "https://goi.to/8jfcm75d";

export function formatDeadlineDisplayIst(iso: string): string {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return "JAN 15, 2027";
    const formatted = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Kolkata",
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(dt);
    return formatted.toUpperCase();
  } catch {
    return "JAN 15, 2027";
  }
}

export function resolveRegistrationDeadlineIso(): string {
  const raw =
    process.env.REGISTRATION_GLOBAL_DEADLINE_IST?.trim() ||
    process.env.REGISTRATION_DEADLINE_AT?.trim();
  if (raw && !Number.isNaN(Date.parse(raw))) {
    return raw;
  }
  return DEFAULT_REGISTRATION_DEADLINE_AT;
}

/** Strip query/tracking params from any social URL before rendering. */
export function cleanSocialUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    parsed.search = "";
    parsed.hash = "";
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return rawUrl.split("?")[0] ?? rawUrl;
  }
}

export const siteConfig = {
  name: BRAND.name,
  shortName: BRAND.shortName,
  orgName: BRAND.org,
  descriptor: "A National Level Cultural Fest",
  subtitle: "Two-Day Intercollegiate Cultural Festival",
  tagline: "Celebrate Culture, Create Memories",
  secondaryTagline: "Where Creativity Takes Flight",
  presentedBy: BRAND.association,
  college: BRAND.college,
  collegeShort: BRAND.collegeShort,
  since: 1957,
  motto: "where quality and ethics matter",
  timezone: "Asia/Kolkata",
  dates: {
    day1: "2027-01-23",
    day2: "2027-01-24",
    startIso: "2027-01-23T08:30:00+05:30",
    endIso: "2027-01-24T20:00:00+05:30",
    display: "23 & 24 January 2027",
    displayShort: "23 & 24 JAN 2027",
  },
  venue: "TCE, Madurai",
  venueFull: "Thiagarajar College of Engineering, Madurai, Tamil Nadu",
  prizePool: "Prize details to be announced",
  registrationFee: {
    amountInr: getConfiguredRegistrationFeeInr(),
    display: REGISTRATION_FEE_DISPLAY,
    note: buildFeeShortLine(process.env.GST_INCLUSIVE === "true"),
  },
  registrationDeadline: {
    get iso(): string {
      return resolveRegistrationDeadlineIso();
    },
    get display(): string {
      return formatDeadlineDisplayIst(resolveRegistrationDeadlineIso());
    },
    overrideClosed: false as boolean | undefined,
  },
  faqPolicies: {
    openAcrossIndia: {
      verified: false,
      statement: "open to college students across India",
    },
    collegeIdRequired: {
      verified: false,
      statement: "Valid college ID cards must be carried for check-in and participation.",
    },
    checkInTimePlace: {
      verified: false,
      time: "08:30 AM",
      place: "the College Entrance",
    },
  },
  urls: {
    site:
      process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "https://traces-2027.vercel.app"),
    registration:
      process.env.NEXT_PUBLIC_REGISTRATION_URL || QR_REGISTRATION_URL,
    qrRegistration: QR_REGISTRATION_URL,
    rulebook: process.env.NEXT_PUBLIC_RULEBOOK_URL?.trim() || null,
  },
  logos: {
    tce: "/brand/tce-logo.png",
    shristhi: "/brand/shristhi-logo.svg",
  },
  contact: {
    instagram: {
      handle: "@tracescultural",
      url: cleanSocialUrl("https://www.instagram.com/tracescultural"),
    },
    email: "tracescultural@gmail.com",
    enquiryPhone: {
      display: "+91 90032 14100",
      e164: "+919003214100",
      tel: "tel:+919003214100",
      label: "Enquiries",
    },
    whatsapp: {
      // TODO(owner): set enabled=true only after confirming the number is on WhatsApp
      enabled: false,
      url: "https://wa.me/919003214100?text=Hi%20TRACES%20Team%2C%20I%20have%20an%20enquiry",
    },
  },
  categories: [
    {
      id: "music-dance",
      slug: "music-and-dance",
      name: "Music & Dance",
      shortName: "Music & Dance",
      colorToken: "magenta",
      cssVar: "var(--rose)",
      iconName: "music",
      tagline: "Rhythm, vocals, classical & contemporary stage energy",
    },
    {
      id: "theatre-stage",
      slug: "theatre-and-stage",
      name: "Theatre & Stage Performances",
      shortName: "Theatre & Stage",
      colorToken: "orange",
      cssVar: "var(--amber)",
      iconName: "drama",
      tagline: "Drama, mime, street play & spotlight storytelling",
    },
    {
      id: "fine-arts",
      slug: "fine-arts",
      name: "Fine Arts",
      shortName: "Fine Arts",
      colorToken: "blue",
      cssVar: "var(--leaf)",
      iconName: "palette",
      tagline: "Brushwork, sketching, craft & visual expression",
    },
    {
      id: "literary",
      slug: "literary-competitions",
      name: "Literary Competitions",
      shortName: "Literary",
      colorToken: "teal",
      cssVar: "var(--teal)",
      iconName: "book-open",
      tagline: "Debate, creative writing, poetry & wordcraft",
    },
    {
      id: "other",
      slug: "other-competitions",
      name: "Other Competitions",
      shortName: "Other Events",
      colorToken: "purple",
      cssVar: "var(--orchid)",
      iconName: "star",
      tagline: "Quizzes, photography, film & signature surprises",
    },
  ] satisfies CategoryConfig[],
  sdgs: [
    {
      number: 4,
      title: "Quality Education",
      cssVar: "var(--sdg-4)",
      statement: "Celebrating student creativity, arts education, and peer learning across campuses.",
    },
    {
      number: 5,
      title: "Gender Equality",
      cssVar: "var(--sdg-5)",
      statement: "Ensuring inclusive stages, equal representation, and safe participation for all.",
    },
    {
      number: 8,
      title: "Decent Work and Economic Growth",
      cssVar: "var(--sdg-8)",
      statement: "Nurturing creative leadership, event management, and cultural entrepreneurship.",
    },
  ] satisfies SdgConfig[],
  // TODO(owner): verify each accreditation and supply official logos in /public/brand/ before flipping verified=true
  accreditations: [
    {
      id: "nirf-eng",
      title: "NIRF 2025 Engineering",
      subtitle: "101–150",
      logo: "/brand/nirf.svg",
      verified: false,
    },
    {
      id: "the",
      title: "THE World University Rankings 2026",
      subtitle: "1501+",
      logo: "/brand/the.svg",
      verified: false,
    },
    {
      id: "qs",
      title: "QS World University Rankings Asia 2026",
      subtitle: "1101–1200",
      logo: "/brand/qs.svg",
      verified: false,
    },
    {
      id: "naac",
      title: "NAAC A++",
      subtitle: "3.56/4.00",
      logo: "/brand/naac.svg",
      verified: false,
    },
    {
      id: "nirf-arch",
      title: "NIRF 2025 Architecture",
      subtitle: "33rd",
      logo: "/brand/nirf.svg",
      verified: false,
    },
    {
      id: "qcfi",
      title: "QCFI Education Sector Award",
      logo: "/brand/qcfi.svg",
      verified: false,
    },
    {
      id: "nba",
      title: "NBA accredited",
      logo: "/brand/nba.svg",
      verified: false,
    },
    {
      id: "5s",
      title: "5S Platinum",
      logo: "/brand/5s.svg",
      verified: false,
    },
    {
      id: "iic",
      title: "Institution's Innovation Council",
      subtitle: "MoE's Innovation Cell",
      logo: "/brand/iic.svg",
      verified: false,
    },
  ] satisfies AccreditationConfig[],
} as const;

export function formatCategoryList(): string {
  const names = siteConfig.categories.map((cat) => cat.name);
  if (names.length === 0) return "";
  if (names.length === 1) return names[0]!;
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

export function getVerifiedAccreditations(): AccreditationConfig[] {
  return siteConfig.accreditations.filter((item) => item.verified);
}

export function isRegistrationClosed(now: Date = new Date()): boolean {
  const override = process.env.REGISTRATION_DEADLINE_OVERRIDE;
  if (override === "closed") return true;
  if (override === "open") return false;
  if (siteConfig.registrationDeadline.overrideClosed) return true;
  return now.getTime() > new Date(siteConfig.registrationDeadline.iso).getTime();
}
