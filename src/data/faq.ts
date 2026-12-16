import { buildFeeFaqAnswer } from "@/config/pricing";
import { siteConfig } from "@/config/site";

export type FaqCategory =
  | "Registration"
  | "Eligibility"
  | "Events"
  | "Payments"
  | "Accommodation"
  | "Transportation"
  | "Schedule"
  | "Campus guidelines";

export interface FaqEntry {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
}

export const faqCategories: FaqCategory[] = [
  "Registration",
  "Eligibility",
  "Events",
  "Payments",
  "Schedule",
  "Campus guidelines",
  "Accommodation",
  "Transportation",
];

export const faqData: FaqEntry[] = [
  {
    id: "eligibility",
    category: "Eligibility",
    question: `Who can participate in ${siteConfig.name}?`,
    answer: [
      `${siteConfig.name} is a ${siteConfig.subtitle.toLowerCase()}`,
      siteConfig.faqPolicies.openAcrossIndia.verified
        ? ` ${siteConfig.faqPolicies.openAcrossIndia.statement}.`
        : " hosted for visiting college contingents.",
      siteConfig.faqPolicies.collegeIdRequired.verified
        ? ` ${siteConfig.faqPolicies.collegeIdRequired.statement}`
        : " Institutional verification and reporting instructions will be confirmed in official organiser notices.",
    ].join(""),
  },
  {
    id: "fee",
    category: "Payments",
    question: "What is the registration fee?",
    answer: buildFeeFaqAnswer(process.env.GST_INCLUSIVE === "true"),
  },
  {
    id: "when-where",
    category: "Schedule",
    question: `When and where is ${siteConfig.name} held?`,
    answer: siteConfig.faqPolicies.checkInTimePlace.verified
      ? `${siteConfig.name} takes place on ${siteConfig.dates.display} at ${siteConfig.venueFull}. Day 1 registration check-in opens at ${siteConfig.faqPolicies.checkInTimePlace.time} at ${siteConfig.faqPolicies.checkInTimePlace.place}.`
      : `${siteConfig.name} takes place on ${siteConfig.dates.display} at ${siteConfig.venueFull}. Gate check-in timing and desk location will be confirmed by ${siteConfig.presentedBy}.`,
  },
  {
    id: "how-to-register",
    category: "Registration",
    question: "How do I register for competitions?",
    answer: `Use the official Register link or scan the registration QR code on this site before ${siteConfig.registrationDeadline.display}.`,
  },
  {
    id: "deadline",
    category: "Registration",
    question: "What is the registration deadline?",
    answer: `Registrations close on ${siteConfig.registrationDeadline.display} (end of day IST).`,
  },
  {
    id: "registration-id",
    category: "Registration",
    question: "What is the Registration / Participant ID format?",
    answer:
      "Your confirmed Registration ID starts with TB (Boy), TG (Girl), or TU (Prefer not to say) depending on the option selected at registration, followed by four digits (for example, TB5821). Legacy participant IDs issued earlier remain valid on Participant Lookup.",
  },
  {
    id: "enquiries",
    category: "Campus guidelines",
    question: "Who should I contact for questions or clarifications?",
    answer: `For enquiries, call ${siteConfig.contact.enquiryPhone.display}, email ${siteConfig.contact.email}, or message ${siteConfig.contact.instagram.handle} on Instagram.`,
  },
];
