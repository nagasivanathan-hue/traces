import { siteConfig } from "@/config/site";
import type { EventItem } from "@/data/events";

export interface IcsEventInput {
  uid: string;
  title: string;
  description: string;
  location: string;
  startIso: string;
  endIso: string;
}

function formatIcsUtc(iso: string): string {
  const date = new Date(iso);
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(input: string): string {
  return input
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

export function buildIcsCalendar(events: IcsEventInput[]): string {
  const nowStamp = formatIcsUtc(new Date().toISOString());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${siteConfig.name}//TCE Madurai//EN`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];

  for (const ev of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${escapeIcsText(ev.uid)}@traces.tce.edu`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${formatIcsUtc(ev.startIso)}`,
      `DTEND:${formatIcsUtc(ev.endIso)}`,
      `SUMMARY:${escapeIcsText(ev.title)}`,
      `DESCRIPTION:${escapeIcsText(ev.description)}`,
      `LOCATION:${escapeIcsText(ev.location)}`,
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function buildFestivalIcs(): string {
  return buildIcsCalendar([
    {
      uid: "traces-2027-festival",
      title: `${siteConfig.name} — ${siteConfig.descriptor}`,
      description: `${siteConfig.college} · ${siteConfig.presentedBy} presents ${siteConfig.name}. ${siteConfig.tagline}. Enquiries: ${siteConfig.contact.enquiryPhone.display}`,
      location: siteConfig.venueFull,
      startIso: siteConfig.dates.startIso,
      endIso: siteConfig.dates.endIso,
    },
  ]);
}

export function buildSingleEventIcs(event: EventItem): string {
  const fallbackStart =
    event.day === 1 ? "2027-01-23T09:00:00+05:30" : "2027-01-24T09:00:00+05:30";
  const fallbackEnd =
    event.day === 1 ? "2027-01-23T18:00:00+05:30" : "2027-01-24T18:00:00+05:30";

  return buildIcsCalendar([
    {
      uid: `traces-2027-${event.slug}`,
      title: `${event.title} — ${siteConfig.name}`,
      description: event.description,
      location: event.venue ? `${event.venue}, ${siteConfig.venueFull}` : siteConfig.venueFull,
      startIso: event.startIso ?? fallbackStart,
      endIso: event.endIso ?? fallbackEnd,
    },
  ]);
}

export function downloadIcsFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
