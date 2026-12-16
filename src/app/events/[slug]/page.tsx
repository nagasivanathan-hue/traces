import { Suspense, type CSSProperties } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Clock,
  FileText,
  MapPin,
  Phone,
  Trophy,
  User,
  Users,
} from "lucide-react";
import { ClusterEventTabs } from "@/components/events/ClusterEventTabs";
import { EventActionsClient } from "@/components/events/EventActionsClient";
import { EventsExplorerClient } from "@/components/events/EventsExplorerClient";
import { PaintBlob } from "@/components/graphics";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge, Card } from "@/components/ui";
import { buildFeeShortLine } from "@/config/pricing";
import { isRegistrationClosed, siteConfig } from "@/config/site";
import { EVENT_STATUS_LABELS, eventsData, getEventStatus } from "@/data/events";
import { evaluateEventRegistrationAvailability } from "@/lib/deadlines";
import { getFeatureFlags } from "@/lib/flags";
import { formatInrAmount, hasEventPrizeData } from "@/lib/prizes";
import { loadPublicEvents } from "@/lib/public-data";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildSingleEventJsonLd,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

interface EventSlugPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return [
    ...siteConfig.categories.map((cat) => ({ slug: cat.slug })),
    ...eventsData.map((ev) => ({ slug: ev.slug })),
  ];
}

export async function generateMetadata({ params }: EventSlugPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = siteConfig.categories.find((c) => c.slug === slug);
  if (category) {
    return buildPageMetadata({
      title: category.name,
      description: `${category.name} competitions at ${siteConfig.name} (${siteConfig.dates.display}) — ${category.tagline}.`,
      path: `/events/${category.slug}`,
    });
  }

  const allEvents = await loadPublicEvents();
  const event = allEvents.find((e) => e.slug === slug);
  if (event) {
    return buildPageMetadata({
      title: event.title,
      description: event.description,
      path: `/events/${event.slug}`,
    });
  }

  return { title: "Competition" };
}

export default async function EventSlugPage({ params }: EventSlugPageProps) {
  const { slug } = await params;
  const allEvents = await loadPublicEvents();
  const category = siteConfig.categories.find((c) => c.slug === slug);

  if (category) {
    const categoryEvents = allEvents.filter((ev) => ev.categorySlug === category.slug);
    const accentStyle: CSSProperties = { ["--accent" as string]: category.cssVar };

    return (
      <>
        <JsonLd
          data={buildBreadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Events", path: "/events" },
            { name: category.name, path: `/events/${category.slug}` },
          ])}
        />
        <main style={accentStyle} className="min-h-[70vh] bg-[var(--bg)] py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <Link
              href="/events"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[var(--blue-text)] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>All Event Categories</span>
            </Link>

            <div className="mt-6 flex flex-col gap-6 rounded-[var(--radius-lg)] border border-[var(--border-strong)]/12 bg-[var(--bg-alt)] p-6 sm:flex-row sm:items-center sm:p-8">
              <PaintBlob
                colorToken={category.colorToken}
                iconName={category.iconName}
                size="lg"
              />
              <div>
                <Badge tone="ink">Category</Badge>
                <h1 className="text-display-lg mt-2 text-[var(--text)]">{category.name}</h1>
                <p className="mt-2 max-w-2xl text-base text-[var(--text-muted)]">{category.tagline}</p>
              </div>
            </div>

            <div className="mt-8">
              <ClusterEventTabs events={categoryEvents} />
            </div>

            <div className="mt-8">
              <Suspense fallback={null}>
                <EventsExplorerClient
                  events={categoryEvents}
                  initialCategorySlug={category.slug}
                  hideCategoryFilter
                />
              </Suspense>
            </div>

            <section aria-labelledby="other-categories" className="mt-16 border-t border-[var(--border-strong)]/12 pt-10">
              <h2
                id="other-categories"
                className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]"
              >
                Explore other categories
              </h2>
              <div className="mt-4 flex flex-wrap gap-3">
                {siteConfig.categories
                  .filter((c) => c.slug !== category.slug)
                  .map((other) => (
                    <Link
                      key={other.id}
                      href={`/events/${other.slug}`}
                      className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-4 py-2 text-sm font-semibold text-[var(--text)] hover:bg-[var(--blue)] hover:text-[var(--cream)]"
                    >
                      {other.name}
                    </Link>
                  ))}
              </div>
            </section>
          </div>
        </main>
      </>
    );
  }

  const event = allEvents.find((e) => e.slug === slug);
  if (!event) {
    notFound();
  }

  const parentCategory = siteConfig.categories.find((c) => c.slug === event.categorySlug);
  const accentStyle: CSSProperties = {
    ["--accent" as string]: parentCategory?.cssVar ?? "var(--magenta)",
  };
  const closed = isRegistrationClosed();
  const flags = getFeatureFlags();
  const eventStatus = getEventStatus(event);
  const siblingEvents = allEvents.filter((e) => e.categorySlug === event.categorySlug);
  const availability = evaluateEventRegistrationAvailability(event);
  const hasPrizes = hasEventPrizeData(event);

  return (
    <>
      <JsonLd data={buildSingleEventJsonLd(event)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Events", path: "/events" },
          ...(parentCategory
            ? [{ name: parentCategory.name, path: `/events/${parentCategory.slug}` }]
            : []),
          { name: event.title, path: `/events/${event.slug}` },
        ])}
      />
      <main style={accentStyle} className="min-h-[70vh] bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-8">
          <Link
            href={parentCategory ? `/events/${parentCategory.slug}` : "/events"}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[var(--blue-text)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to {parentCategory?.name ?? "Events"}</span>
          </Link>

          <div className="mt-4">
            <ClusterEventTabs events={siblingEvents} activeSlug={event.slug} />
          </div>

          <div className="mt-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="magenta">{parentCategory?.name ?? "Competition"}</Badge>
              {event.club ? <Badge tone="blue">{event.club} Club</Badge> : null}
              {event.format ? <Badge tone="ink">{event.format}</Badge> : null}
              <Badge tone={eventStatus === "registration_closed" ? "crimson" : "teal"}>
                {EVENT_STATUS_LABELS[eventStatus]}
              </Badge>
            </div>
            <h1 className="text-display-lg mt-3 text-[var(--text)]">{event.title}</h1>
            <p className="mt-2 text-lg text-[var(--text-muted)]">{event.tagline}</p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <div className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-strong)]/12 bg-[var(--bg-alt)] px-4 py-2 text-sm font-semibold text-[var(--text)]">
              <Calendar className="h-4 w-4 text-[var(--blue-text)]" aria-hidden="true" />
              <span>
                Day {event.day}
                {event.timeDisplay ? ` · ${event.timeDisplay}` : ""}
              </span>
            </div>
            {event.duration ? (
              <div className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-strong)]/12 bg-[var(--bg-alt)] px-4 py-2 text-sm font-semibold text-[var(--text)]">
                <Clock className="h-4 w-4 text-[var(--violet-text)]" aria-hidden="true" />
                <span>{event.duration}</span>
              </div>
            ) : null}
            {event.venue ? (
              <Link
                href={`/explore?venue=${encodeURIComponent(event.venue)}`}
                className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-strong)]/12 bg-[var(--bg-alt)] px-4 py-2 text-sm font-semibold text-[var(--text)] hover:border-[var(--blue)]"
              >
                <MapPin className="h-4 w-4 text-[var(--magenta-text)]" aria-hidden="true" />
                <span>{event.venue}</span>
              </Link>
            ) : null}
            <div className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-strong)]/12 bg-[var(--bg-alt)] px-4 py-2 text-sm font-semibold text-[var(--text)]">
              {event.mode === "solo" ? (
                <User className="h-4 w-4 text-[var(--teal)]" aria-hidden="true" />
              ) : (
                <Users className="h-4 w-4 text-[var(--teal)]" aria-hidden="true" />
              )}
              <span>
                {event.mode === "solo"
                  ? "Individual"
                  : event.mode === "team"
                    ? `Group · ${event.teamSize.min}–${event.teamSize.max} members`
                    : `Individual or Group · ${event.teamSize.min}–${event.teamSize.max} members`}
              </span>
            </div>
            {event.maxParticipants ? (
              <div className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-strong)]/12 bg-[var(--bg-alt)] px-4 py-2 text-sm font-semibold text-[var(--text)]">
                <span>Max Participants: {event.maxParticipants}</span>
              </div>
            ) : null}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            {!closed && availability.open ? (
              <Link
                href={`/register?event=${event.slug}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-6 py-2.5 text-sm font-semibold text-[var(--cream)] shadow-[var(--shadow-1)] hover:opacity-95"
              >
                <span>Register for this Event</span>
              </Link>
            ) : null}
            {event.rulebooks && event.rulebooks.length > 0 ? (
              <a
                href={event.rulebooks[0]?.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border-2 border-[var(--gold)] bg-[var(--surface)] px-5 py-2 text-sm font-bold text-[var(--gold)] hover:bg-[var(--raised)]"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>Download Rulebook (PDF)</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : null}
            <EventActionsClient event={event} />
          </div>

          <Card accentVar="var(--gold)" className="mt-6 bg-[var(--surface)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-[var(--gold)]" aria-hidden="true" />
                <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--ivory)]">
                  Prize Money
                </h2>
              </div>
              {availability.closesAt ? (
                <span className="text-xs font-semibold text-[var(--soft)]">
                  Registration closes: {availability.closesAtIst}
                </span>
              ) : null}
            </div>
            {hasPrizes ? (
              <dl className="mt-3 grid gap-3 sm:grid-cols-3">
                {typeof event.prizeFirst === "number" && event.prizeFirst > 0 ? (
                  <div className="rounded-[var(--radius-md)] border border-[var(--border-soft)] bg-[var(--night-deep)]/60 px-4 py-3">
                    <dt className="text-xs font-bold text-[var(--gold)] uppercase">1st Prize</dt>
                    <dd className="mt-0.5 font-[family-name:var(--font-mono)] text-xl font-extrabold text-[var(--ivory)]">
                      {formatInrAmount(event.prizeFirst)}
                    </dd>
                  </div>
                ) : null}
                {typeof event.prizeSecond === "number" && event.prizeSecond > 0 ? (
                  <div className="rounded-[var(--radius-md)] border border-[var(--border-soft)] bg-[var(--night-deep)]/60 px-4 py-3">
                    <dt className="text-xs font-bold text-[var(--soft)] uppercase">2nd Prize</dt>
                    <dd className="mt-0.5 font-[family-name:var(--font-mono)] text-xl font-extrabold text-[var(--ivory)]">
                      {formatInrAmount(event.prizeSecond)}
                    </dd>
                  </div>
                ) : null}
                {typeof event.prizeThird === "number" && event.prizeThird > 0 ? (
                  <div className="rounded-[var(--radius-md)] border border-[var(--border-soft)] bg-[var(--night-deep)]/60 px-4 py-3">
                    <dt className="text-xs font-bold text-[var(--dim)] uppercase">3rd Prize</dt>
                    <dd className="mt-0.5 font-[family-name:var(--font-mono)] text-xl font-extrabold text-[var(--ivory)]">
                      {formatInrAmount(event.prizeThird)}
                    </dd>
                  </div>
                ) : null}
              </dl>
            ) : (
              <p className="mt-2 text-sm text-[var(--soft)]">
                {event.prizeNotes?.trim() || "Prize details to be announced"}
              </p>
            )}
          </Card>

          <div className="mt-10 grid gap-6 md:grid-cols-12">
            <Card className="p-6 md:col-span-8">
              <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                Overview &amp; Rules
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
                {event.description}
              </p>
              {event.rules.length > 0 ? (
                <ul className="mt-5 list-disc space-y-2 pl-5 text-sm text-[var(--text)]">
                  {event.rules.map((rule, i) => (
                    <li key={i}>{rule}</li>
                  ))}
                </ul>
              ) : null}

              {event.eligibility ? (
                <div className="mt-5 rounded-[var(--radius-md)] border border-[var(--border-strong)]/12 bg-[var(--bg-alt)] p-4">
                  <h3 className="font-[family-name:var(--font-display)] text-sm font-extrabold text-[var(--text)] uppercase">
                    Eligibility
                  </h3>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">{event.eligibility}</p>
                </div>
              ) : null}

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-[var(--radius-md)] border border-[var(--border-strong)]/12 bg-[var(--bg-alt)] p-4">
                  <h3 className="font-[family-name:var(--font-display)] text-sm font-extrabold text-[var(--text)] uppercase">
                    Reporting Time &amp; Venue Check-In
                  </h3>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">
                    Report at {event.venue ?? "the designated venue"} at least 30 minutes prior to{" "}
                    {event.timeDisplay ?? "the scheduled stage slot"} with your valid College ID
                    card and {siteConfig.name} Registration ID.
                  </p>
                </div>
                <div className="rounded-[var(--radius-md)] border border-[var(--border-strong)]/12 bg-[var(--bg-alt)] p-4">
                  <h3 className="font-[family-name:var(--font-display)] text-sm font-extrabold text-[var(--text)] uppercase">
                    Registration Instructions
                  </h3>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">
                    {buildFeeShortLine(flags.gstInclusive)} Complete registration before{" "}
                    {siteConfig.registrationDeadline.display}.
                  </p>
                </div>
              </div>

              {event.objectives ? (
                <div className="mt-5">
                  <h3 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--text)]">
                    Objectives
                  </h3>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">{event.objectives}</p>
                </div>
              ) : null}

              {event.judgingCriteria && event.judgingCriteria.length > 0 ? (
                <div className="mt-6 border-t border-[var(--border-strong)]/10 pt-5">
                  <h3 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--text)]">
                    Judging Criteria
                  </h3>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[var(--text-muted)]">
                    {event.judgingCriteria.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {event.requiredMaterials && event.requiredMaterials.length > 0 ? (
                <div className="mt-6 border-t border-[var(--border-strong)]/10 pt-5">
                  <h3 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--text)]">
                    Required Materials
                  </h3>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[var(--text-muted)]">
                    {event.requiredMaterials.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {event.disqualification && event.disqualification.length > 0 ? (
                <div className="mt-6 border-t border-[var(--border-strong)]/10 pt-5">
                  <h3 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--crimson-deep)]">
                    Disqualification Rules
                  </h3>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[var(--text-muted)]">
                    {event.disqualification.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {event.rulebooks && event.rulebooks.length > 0 ? (
                <div className="mt-6 flex flex-wrap gap-3 border-t border-[var(--border-strong)]/10 pt-5">
                  {event.rulebooks.map((rb, idx) => (
                    <a
                      key={rb.url}
                      href={rb.url}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border-2 border-[var(--amber)]/60 bg-[var(--bg-alt)] px-5 py-2 text-sm font-bold text-[var(--text)] hover:bg-[var(--amber)] hover:text-[var(--night)]"
                    >
                      <FileText className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {event.rulebooks!.length === 1 && idx === 0
                          ? "Download Rulebook (PDF)"
                          : `Download Rulebook (PDF) · ${rb.label}`}
                      </span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              ) : null}
            </Card>

            <Card className="bg-[var(--bg-alt)] p-6 md:col-span-4">
              <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
                Event Coordinators
              </h2>
              {event.coordinators.length > 0 ? (
                <ul className="mt-4 space-y-3 text-sm">
                  {event.coordinators.map((coord, idx) => (
                    <li
                      key={`${coord.name}-${idx}`}
                      className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-card)]/60 p-2.5"
                    >
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border border-[var(--border-strong)]/40 bg-[var(--raised)]">
                        {coord.photoUrl ? (
                          <Image
                            src={coord.photoUrl}
                            alt={coord.name}
                            fill
                            sizes="56px"
                            className="object-cover object-top"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[var(--gold)]">
                            <Users className="h-5 w-5" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className="truncate font-bold text-[var(--text)]">{coord.name}</p>
                        {coord.role ? (
                          <p className="text-xs text-[var(--text-muted)]">{coord.role}</p>
                        ) : null}
                        {coord.phone ? (
                          <a
                            href={`tel:${coord.phone.replace(/\s+/g, "")}`}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--blue-text)] hover:underline"
                          >
                            <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{coord.phone}</span>
                          </a>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : event.coordinatorName ? (
                <div className="mt-4 space-y-1 text-sm">
                  <p className="font-bold text-[var(--text)]">{event.coordinatorName}</p>
                  {event.coordinatorContact ? (
                    <a
                      href={`tel:${event.coordinatorContact.replace(/\s+/g, "")}`}
                      className="inline-flex items-center gap-1.5 text-[var(--blue-text)] hover:underline"
                    >
                      <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{event.coordinatorContact}</span>
                    </a>
                  ) : null}
                </div>
              ) : (
                <p className="mt-3 text-sm text-[var(--text-muted)]">
                  For queries, reach the central desk at{" "}
                  <a
                    href={siteConfig.contact.enquiryPhone.tel}
                    className="font-semibold text-[var(--blue-text)] hover:underline"
                  >
                    {siteConfig.contact.enquiryPhone.display}
                  </a>
                  .
                </p>
              )}
            </Card>
          </div>
        </div>
      </main>
    </>
  );
}
