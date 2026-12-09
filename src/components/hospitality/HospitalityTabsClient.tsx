"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Compass,
  DoorOpen,
  HelpCircle,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { InstagramIcon } from "@/components/graphics";
import { Card, EmailAddress } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { faqData } from "@/data/faq";
import { visitData } from "@/data/visit";

type HospitalityTabId =
  | "arrival"
  | "fee"
  | "faqs"
  | "guidelines"
  | "reach"
  | "contacts";

const TABS: Array<{
  id: HospitalityTabId;
  label: string;
  icon: typeof DoorOpen;
}> = [
  { id: "arrival", label: "Arrival & Check-in", icon: DoorOpen },
  { id: "fee", label: "Fee & Pass Policy", icon: Ticket },
  { id: "faqs", label: "Visitor FAQs", icon: HelpCircle },
  { id: "guidelines", label: "Campus Rules", icon: ShieldCheck },
  { id: "reach", label: "How To Reach", icon: Compass },
  { id: "contacts", label: "Helpline & Contacts", icon: Phone },
];

export function HospitalityTabsClient() {
  const [activeTab, setActiveTab] = useState<HospitalityTabId>("arrival");

  return (
    <div className="space-y-8">
      {/* 2x3 Icon + Label Tab Grid */}
      <div
        role="tablist"
        aria-label="Hospitality sections"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-14 items-center gap-3 rounded-[var(--radius-lg)] border-2 px-5 py-3 text-left text-sm font-extrabold transition-all ${
                active
                  ? "border-[var(--blue)] bg-[var(--blue)] text-white shadow-[var(--shadow-blue)]"
                  : "border-[var(--border-subtle)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--blue)] hover:bg-[var(--blue-tint)]"
              }`}
            >
              <Icon
                className={`h-5 w-5 shrink-0 ${active ? "text-[var(--gold)]" : "text-[var(--blue)]"}`}
                aria-hidden="true"
              />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Single Structured Content Panel */}
      <Card accentVar="var(--blue)" className="bg-[var(--surface-card)] p-6 text-[var(--ink)] sm:p-10">
        {activeTab === "arrival" ? (
          <div className="space-y-4">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--blue)]">
              Participant Arrival &amp; Check-In Instructions
            </h2>
            <ul className="list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
              <li>
                {visitData.gateDetails ??
                  "Day 1 Registration & Check-in runs from 08:30 AM to 10:00 AM at the TCE College Entrance."}
              </li>
              <li>
                Every visiting student must present their valid college ID card along with their
                registration confirmation or TRACES27-XXXXX digital QR pass.
              </li>
              <li>
                Accommodation availability or hospitality desk stay notes will be published here once
                confirmed by {siteConfig.presentedBy}.
              </li>
            </ul>
          </div>
        ) : null}

        {activeTab === "fee" ? (
          <div className="space-y-4">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--blue)]">
              Registration Fee &amp; Pass Structure
            </h2>
            <p className="text-base font-bold text-[var(--ink)]">
              {siteConfig.registrationFee.display} ({siteConfig.registrationFee.note})
            </p>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
              <li>
                One single pass enables entry across TRACES &apos;27 competitions taking place on{" "}
                {siteConfig.dates.display}.
              </li>
              <li>
                Online registration deadline:{" "}
                <strong className="text-[var(--crimson)]">
                  {siteConfig.registrationDeadline.display}
                </strong>{" "}
                (end of day IST).
              </li>
              <li>
                Review full terms and official policy at{" "}
                <Link href="/legal/terms" className="font-bold text-[var(--blue)] underline hover:text-[var(--blue-hover)]">
                  Terms of Participation
                </Link>
                .
              </li>
            </ul>
          </div>
        ) : null}

        {activeTab === "faqs" ? (
          <div className="space-y-4">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--blue)]">
              Hospitality &amp; Visitor FAQs
            </h2>
            <dl className="space-y-4">
              {faqData.map((item) => (
                <div
                  key={item.id}
                  className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--paper)] p-4"
                >
                  <dt className="font-bold text-[var(--ink)]">{item.question}</dt>
                  <dd className="mt-1 text-sm text-[var(--muted)]">{item.answer}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}

        {activeTab === "guidelines" ? (
          <div className="space-y-4">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--blue)]">
              Campus Guidelines &amp; Code of Conduct
            </h2>
            <ul className="list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
              <li>Carry valid college identification at all campus gates and competition halls.</li>
              <li>
                Respect campus property, auditorium decorum, and judges’ decisions across all 22
                competitions.
              </li>
              <li>
                Read our complete{" "}
                <Link
                  href="/legal/code-of-conduct"
                  className="font-bold text-[var(--blue)] underline hover:text-[var(--blue-hover)]"
                >
                  Festival Code of Conduct
                </Link>{" "}
                prior to reporting.
              </li>
            </ul>
          </div>
        ) : null}

        {activeTab === "reach" ? (
          <div className="space-y-4">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--blue)]">
              How To Reach {siteConfig.college}
            </h2>
            <p className="text-sm text-[var(--muted)]">{siteConfig.venueFull}</p>
            <div className="grid gap-4 sm:grid-cols-3">
              {visitData.travel.map((t) => (
                <div
                  key={t.mode}
                  className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--paper)] p-4"
                >
                  <p className="font-bold text-[var(--ink)]">{t.title}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {t.details ??
                      "Confirmed transit directions will be updated by the hospitality team."}
                  </p>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={visitData.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--magenta-deep)] px-5 py-2 text-sm font-bold text-white shadow-[var(--shadow-magenta)] hover:bg-[var(--magenta-press)]"
              >
                <MapPin className="h-4 w-4" aria-hidden="true" />
                <span>Open in Google Maps</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <Link
                href="/explore"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border-[1.5px] border-[var(--blue)] bg-transparent px-5 py-2 text-sm font-bold text-[var(--blue)] hover:bg-[var(--blue-tint)]"
              >
                <span>Open Campus Venue Map</span>
              </Link>
            </div>
          </div>
        ) : null}

        {activeTab === "contacts" ? (
          <div className="space-y-4">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--blue)]">
              Hospitality &amp; Emergency Help Desk
            </h2>
            <p className="text-sm text-[var(--muted)]">
              {visitData.enquiryHours ??
                "Reach the Shristhi Cultural Association organising desk for official arrival, registration, and campus queries."}
            </p>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[var(--blue)]" aria-hidden="true" />
                <a
                  href={siteConfig.contact.enquiryPhone.tel}
                  className="font-bold text-[var(--ink)] hover:underline"
                >
                  {siteConfig.contact.enquiryPhone.display}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-[var(--magenta-deep)]" aria-hidden="true" />
                <EmailAddress className="font-bold text-[var(--ink)] underline" />
              </li>
              <li className="flex items-center gap-2.5">
                <InstagramIcon className="h-4 w-4 text-[var(--purple)]" />
                <a
                  href={siteConfig.contact.instagram.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[var(--ink)] hover:underline"
                >
                  {siteConfig.contact.instagram.handle}
                </a>
              </li>
            </ul>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
