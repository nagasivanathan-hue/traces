import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BedDouble, CalendarClock, CheckCircle2, MessageCircle, Phone, ShieldAlert } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge, Card } from "@/components/ui";
import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";
import { loadAccommodationConfig } from "@/lib/public-data";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Accommodation",
  description: `Outstation participant accommodation enquiries, coordinator contact, and official stay guidance for ${BRAND.name} at ${siteConfig.college}.`,
  path: "/accommodation",
});

export default async function AccommodationPage() {
  const config = await loadAccommodationConfig();

  const tbaItems = [
    {
      label: "Availability & Hostel Capacity",
      value: config.availabilityStatus ?? "To be announced",
      configured: Boolean(config.availabilityStatus),
    },
    {
      label: "Rooms & Allocation",
      value: config.roomsNote ?? "To be announced",
      configured: Boolean(config.roomsNote),
    },
    {
      label: "Accommodation Fee",
      value: config.feeNote ?? "To be announced",
      configured: Boolean(config.feeNote),
    },
    {
      label: "Check-in & Check-out Timings",
      value: config.checkinTimings ?? "To be announced",
      configured: Boolean(config.checkinTimings),
    },
  ];

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Hospitality", path: "/hospitality" },
          { name: "Accommodation", path: "/accommodation" },
        ])}
      />
      <main className="min-h-[75vh] bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-5xl space-y-10 px-4 sm:px-8">
          {/* Header */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <Badge tone="gold">Outstation Participant Support</Badge>
              <h1 className="text-display-lg mt-4 text-[var(--text)]">
                Accommodation
              </h1>
              <p className="mt-3 text-base text-[var(--text-muted)] sm:text-lg">
                Official stay coordination and instructions for outstation participants visiting{" "}
                {siteConfig.college} for {BRAND.name} ({siteConfig.dates.display}).
              </p>
            </div>
            <Link
              href="/hospitality"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--blue-text)] hover:underline"
            >
              <span>Hospitality &amp; Arrival Guide</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Coordinator Card */}
          <Card
            accentVar="var(--amber)"
            className="border-[var(--amber)]/35 bg-[var(--surface-card)] p-6 sm:p-8"
          >
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2">
                <p className="text-xs font-extrabold tracking-widest text-[var(--amber)] uppercase">
                  Official Accommodation Coordinator
                </p>
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
                  {config.coordinatorName}
                </h2>
                <p className="text-sm text-[var(--text-muted)]">
                  Student Coordinator · {siteConfig.collegeShort} · {BRAND.association} · Helpline{" "}
                  <span className="font-mono font-bold text-[var(--text)]">
                    {config.phoneDisplay}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={config.phoneTel}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-pill)] bg-ember px-5 py-2.5 text-sm font-extrabold text-[var(--night)] shadow-ember transition hover:brightness-110"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  <span>Call {config.phoneDisplay}</span>
                </a>
                <a
                  href={config.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-pill)] border border-[var(--teal)]/45 bg-[var(--teal)]/15 px-5 py-2.5 text-sm font-extrabold text-[var(--teal)] transition hover:bg-[var(--teal)]/25"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>WhatsApp Coordinator</span>
                </a>
              </div>
            </div>
          </Card>

          {/* Request Instructions */}
          <Card
            accentVar="var(--blue)"
            className="bg-[var(--surface-card)] p-6 sm:p-8"
          >
            <div className="flex items-center gap-2.5 text-[var(--blue-text)]">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                How to Request Accommodation
              </h2>
            </div>
            <ol className="mt-4 space-y-3">
              {config.instructions.map((step, index) => (
                <li
                  key={index}
                  className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--border-strong)]/15 bg-[var(--bg-alt)] p-3.5 text-sm leading-relaxed text-[var(--text-muted)]"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--amber)]/20 text-xs font-extrabold text-[var(--amber)]">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </Card>

          {/* Configurable Status & To Be Announced Slots */}
          <section aria-labelledby="accommodation-details-heading" className="space-y-4">
            <div className="flex items-center gap-2 text-[var(--amber)]">
              <BedDouble className="h-5 w-5" aria-hidden="true" />
              <h2
                id="accommodation-details-heading"
                className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]"
              >
                Stay Availability, Fees &amp; Timings
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {tbaItems.map((item) => (
                <Card
                  key={item.label}
                  className="flex flex-col justify-between gap-2 bg-[var(--surface-card)] p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold tracking-wider text-[var(--text-muted)] uppercase">
                      {item.label}
                    </span>
                    <Badge tone={item.configured ? "teal" : "gold"}>
                      {item.configured ? "Published" : "To be announced"}
                    </Badge>
                  </div>
                  <p className="text-sm font-semibold text-[var(--text)]">
                    {item.value}
                  </p>
                </Card>
              ))}
            </div>

            <Card className="bg-[var(--surface-card)] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[var(--amber)]">
                  <CalendarClock className="h-4 w-4" aria-hidden="true" />
                  <h3 className="text-sm font-extrabold tracking-wider text-[var(--text)] uppercase">
                    Stay Guidelines &amp; Rules
                  </h3>
                </div>
                <Badge tone={config.rules.length > 0 ? "teal" : "gold"}>
                  {config.rules.length > 0 ? `${config.rules.length} Rules` : "To be announced"}
                </Badge>
              </div>
              {config.rules.length > 0 ? (
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[var(--text-muted)]">
                  {config.rules.map((rule, idx) => (
                    <li key={idx}>{rule}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-[var(--text-muted)]">
                  Hostel and stay rules are to be announced. Please contact{" "}
                  <strong className="text-[var(--text)]">{config.coordinatorName}</strong> on{" "}
                  <a href={config.phoneTel} className="font-semibold text-[var(--amber)] underline">
                    {config.phoneDisplay}
                  </a>{" "}
                  for current status.
                </p>
              )}
            </Card>
          </section>

          {/* Note */}
          <Card className="flex items-start gap-3 border-[var(--border-strong)]/20 bg-[var(--bg-alt)] p-4 text-xs leading-relaxed text-[var(--text-muted)]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--amber)]" aria-hidden="true" />
            <span>
              Accommodation requests are handled directly by the official TRACES’27 Hospitality desk and
              are not collected inside the competition registration form. Complete your event
              registration at{" "}
              <Link href="/register" className="font-bold text-[var(--amber)] underline">
                /register
              </Link>{" "}
              first so you can share your Registration ID when contacting the coordinator.
            </span>
          </Card>
        </div>
      </main>
    </>
  );
}
