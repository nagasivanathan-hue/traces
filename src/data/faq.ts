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
    question: "Who can participate in TRACES 2027?",
    answer: `${siteConfig.name} is a ${siteConfig.subtitle.toLowerCase()} open to college students across India. Valid college ID cards must be carried for check-in and participation.`,
  },
  {
    id: "fee",
    category: "Payments",
    question: "What is the registration fee?",
    answer: `The registration fee is ${siteConfig.registrationFee.display} (${siteConfig.registrationFee.note}). Register once and take part in the events of your choice.`,
  },
  {
    id: "when-where",
    category: "Schedule",
    question: "When and where is TRACES 2027 held?",
    answer: `${siteConfig.name} takes place on ${siteConfig.dates.display} at ${siteConfig.venueFull}. Day 1 registration check-in opens at 08:30 AM at the College Entrance.`,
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
    id: "enquiries",
    category: "Campus guidelines",
    question: "Who should I contact for questions or clarifications?",
    answer: `For enquiries, call ${siteConfig.contact.enquiryPhone.display}, email ${siteConfig.contact.email}, or message ${siteConfig.contact.instagram.handle} on Instagram.`,
  },
];
