"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Calendar,
  FileText,
  MapPin,
  Search,
  Users,
} from "lucide-react";
import { PaintBlob } from "@/components/graphics";
import { Badge, Card, Chip, EmptyState, Input, useToast } from "@/components/ui";
import { siteConfig } from "@/config/site";
import {
  EVENT_STATUS_LABELS,
  getEventStatus,
  type EventItem,
  type EventLifecycleStatus,
  type EventMode,
} from "@/data/events";
import { analyzeScheduleConflicts } from "@/lib/shortlist";
import { useShortlist } from "@/lib/useShortlist";

export interface EventsExplorerClientProps {
  events: EventItem[];
  initialCategorySlug?: string;
  hideCategoryFilter?: boolean;
}

export function EventsExplorerClient({
  events,
  initialCategorySlug = "all",
  hideCategoryFilter = false,
}: EventsExplorerClientProps) {
  const { pushToast } = useToast();
  const [query, setQuery] = useState("");
  const [categorySlug, setCategorySlug] = useState(initialCategorySlug);
  const [dayFilter, setDayFilter] = useState<"all" | 1 | 2>("all");
  const [modeFilter, setModeFilter] = useState<"all" | EventMode>("all");
  const [clubFilter, setClubFilter] = useState<string>("all");
  const [venueFilter, setVenueFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | EventLifecycleStatus>("all");
  const [sortBy, setSortBy] = useState<"schedule" | "alpha-asc" | "alpha-desc">("schedule");
  const [onlySaved, setOnlySaved] = useState(false);
  const { savedSlugs, toggleSlug } = useShortlist();

  const clubs = useMemo(
    () =>
      Array.from(
        new Set(events.map((ev) => ev.club).filter((club): club is string => Boolean(club)))
      ).sort((a, b) => a.localeCompare(b)),
    [events]
  );

  const venues = useMemo(
    () =>
      Array.from(
        new Set(events.map((ev) => ev.venue).filter((v): v is string => Boolean(v)))
      ).sort((a, b) => a.localeCompare(b)),
    [events]
  );

  const toggleSaved = (ev: EventItem) => {
    const added = toggleSlug(ev.slug);
    pushToast(
      added ? `Saved "${ev.title}" to My Events` : `Removed "${ev.title}" from My Events`,
      added ? "success" : "info"
    );
  };

  const savedEvents = useMemo(
    () => events.filter((ev) => savedSlugs.includes(ev.slug)),
    [events, savedSlugs]
  );

  const conflictReport = useMemo(
    () => analyzeScheduleConflicts(savedEvents, 15),
    [savedEvents]
  );

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = events.filter((ev) => {
      if (categorySlug !== "all" && ev.categorySlug !== categorySlug) return false;
      if (dayFilter !== "all" && ev.day !== dayFilter) return false;
      if (modeFilter !== "all" && ev.mode !== modeFilter && ev.mode !== "both") return false;
      if (clubFilter !== "all" && ev.club !== clubFilter) return false;
      if (venueFilter !== "all" && ev.venue !== venueFilter) return false;
      if (statusFilter !== "all" && getEventStatus(ev) !== statusFilter) return false;
      if (onlySaved && !savedSlugs.includes(ev.slug)) return false;
      if (q) {
        const hay = `${ev.title} ${ev.tagline} ${ev.description} ${ev.club ?? ""} ${ev.venue ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (sortBy === "alpha-asc") {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sortBy === "alpha-desc") {
      return [...list].sort((a, b) => b.title.localeCompare(a.title));
    }
    return [...list].sort((a, b) => {
      if (a.day !== b.day) return a.day - b.day;
      const aTime = a.startIso ? Date.parse(a.startIso) : Number.MAX_SAFE_INTEGER;
      const bTime = b.startIso ? Date.parse(b.startIso) : Number.MAX_SAFE_INTEGER;
      return aTime - bTime;
    });
  }, [
    events,
    categorySlug,
    dayFilter,
    modeFilter,
    clubFilter,
    venueFilter,
    statusFilter,
    onlySaved,
    savedSlugs,
    query,
    sortBy,
  ]);

  if (events.length === 0) {
    return (
      <div className="space-y-10">
        {!hideCategoryFilter ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {siteConfig.categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/events/${cat.slug}`}
                className="group block rounded-[var(--radius-lg)]"
              >
                <Card
                  interactive
                  accentVar={cat.cssVar}
                  className="flex h-full flex-col items-center p-5 text-center"
                >
                  <PaintBlob colorToken={cat.colorToken} iconName={cat.iconName} size="sm" />
                  <h2 className="mt-3 font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--text)]">
                    {cat.name}
                  </h2>
                  <p className="mt-1.5 flex-1 text-xs text-[var(--text-muted)]">{cat.tagline}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[var(--blue-text)] group-hover:underline">
                    <span>Category page</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </Card>
              </Link>
            ))}
          </div>
        ) : null}

        <EmptyState
          title="Confirmed events & rules releasing soon"
          description="The Shristhi Cultural Association organising committee is finalising individual competition names, team limits, and stage timings. Download the official rulebook or check back shortly."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              {siteConfig.urls.rulebook ? (
                <a
                  href={siteConfig.urls.rulebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2.5 text-sm font-semibold text-[var(--cream)] shadow-[var(--shadow-1)] hover:opacity-95"
                >
                  <span>Official Rulebook</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : null}
              <a
                href={siteConfig.urls.registration}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border-2 border-[var(--border-strong)] px-5 py-2 text-sm font-semibold text-[var(--text)] hover:bg-[var(--blue)] hover:text-[var(--cream)]"
              >
                <span>Registration Portal</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {conflictReport.overlaps.length > 0 ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--crimson)] bg-[var(--crimson-tint)] p-4 text-sm text-[var(--text)]"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--red)]" aria-hidden="true" />
          <div>
            <p className="font-bold">Schedule Conflict Detected (Time Overlap)</p>
            <ul className="mt-1 list-disc pl-5">
              {conflictReport.overlaps.map((c) => (
                <li key={`${c.a.slug}-${c.b.slug}`}>{c.message}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      {conflictReport.warnings.length > 0 ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--gold)] bg-[var(--gold-tint)] p-4 text-sm text-[var(--text)]"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--orange)]" aria-hidden="true" />
          <div>
            <p className="font-bold">Short Transition Buffer Notice (&lt; 15 min)</p>
            <ul className="mt-1 list-disc pl-5">
              {conflictReport.warnings.map((c) => (
                <li key={`${c.a.slug}-${c.b.slug}`}>{c.message}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      <div className="cream-surface rounded-[var(--radius-lg)] border border-[var(--ink)]/15 bg-[var(--cream)] p-4 text-[var(--ink)] sm:p-5">
        <div className="grid gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-5">
            <Input
              label="Search competitions"
              placeholder="Search by title or description…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2 md:col-span-7">
            <Chip selected={dayFilter === "all"} onClick={() => setDayFilter("all")}>
              All Days
            </Chip>
            <Chip selected={dayFilter === 1} onClick={() => setDayFilter(1)}>
              Day 1 · Jan 23
            </Chip>
            <Chip selected={dayFilter === 2} onClick={() => setDayFilter(2)}>
              Day 2 · Jan 24
            </Chip>
            <Chip selected={modeFilter === "solo"} onClick={() => setModeFilter(modeFilter === "solo" ? "all" : "solo")}>
              Solo
            </Chip>
            <Chip selected={modeFilter === "team"} onClick={() => setModeFilter(modeFilter === "team" ? "all" : "team")}>
              Team
            </Chip>
            <Chip selected={onlySaved} tone="accent" onClick={() => setOnlySaved((v) => !v)}>
              My Events ({savedEvents.length})
            </Chip>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-strong)]/10 pt-4">
          {clubs.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-muted)] uppercase">
                Club:
              </span>
              <Chip selected={clubFilter === "all"} onClick={() => setClubFilter("all")}>
                All Clubs
              </Chip>
              {clubs.map((club) => (
                <Chip
                  key={club}
                  selected={clubFilter === club}
                  onClick={() => setClubFilter(club)}
                >
                  {club}
                </Chip>
              ))}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[var(--text)]">
              <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)] uppercase">
                Venue:
              </span>
              <select
                aria-label="Filter competitions by venue"
                value={venueFilter}
                onChange={(e) => setVenueFilter(e.target.value)}
                className="min-h-10 rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--text)]"
              >
                <option value="all">All Venues</option>
                {venues.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-bold text-[var(--text)]">
              <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)] uppercase">
                Status:
              </span>
              <select
                aria-label="Filter competitions by status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "all" | EventLifecycleStatus)
                }
                className="min-h-10 rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--text)]"
              >
                <option value="all">All Statuses</option>
                {(Object.keys(EVENT_STATUS_LABELS) as EventLifecycleStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {EVENT_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-bold text-[var(--text)]">
              <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)] uppercase">
                Sort:
              </span>
              <select
                aria-label="Sort competitions"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "schedule" | "alpha-asc" | "alpha-desc")
                }
                className="min-h-10 rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--text)]"
              >
                <option value="schedule">Schedule Order</option>
                <option value="alpha-asc">Alphabetical (A–Z)</option>
                <option value="alpha-desc">Alphabetical (Z–A)</option>
              </select>
            </label>
          </div>
        </div>

        {!hideCategoryFilter ? (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border-strong)]/10 pt-4">
            <Chip selected={categorySlug === "all"} onClick={() => setCategorySlug("all")}>
              All Categories
            </Chip>
            {siteConfig.categories.map((cat) => (
              <Chip
                key={cat.id}
                selected={categorySlug === cat.slug}
                onClick={() => setCategorySlug(cat.slug)}
              >
                {cat.shortName}
              </Chip>
            ))}
          </div>
        ) : null}
      </div>

      {filteredEvents.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" aria-hidden="true" />}
          title="No matching competitions"
          description="Try clearing your search term or switching category and day filters."
          action={
            <button
              type="button"
              onClick={() => {
                setQuery("");
                if (!hideCategoryFilter) setCategorySlug("all");
                setDayFilter("all");
                setModeFilter("all");
                setClubFilter("all");
                setVenueFilter("all");
                setStatusFilter("all");
                setSortBy("schedule");
                setOnlySaved(false);
              }}
              className="inline-flex min-h-11 items-center rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-semibold text-[var(--cream)]"
            >
              Reset filters
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((ev) => {
            const category = siteConfig.categories.find((c) => c.slug === ev.categorySlug);
            const isSaved = savedSlugs.includes(ev.slug);
            const evStatus = getEventStatus(ev);
            return (
              <Card
                key={ev.slug}
                interactive
                accentVar={category?.cssVar ?? "var(--magenta)"}
                className="flex flex-col p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="ink">{category?.shortName ?? "Competition"}</Badge>
                    {ev.club ? <Badge tone="blue">{ev.club}</Badge> : null}
                    <Badge tone={evStatus === "registration_closed" ? "crimson" : "teal"}>
                      {EVENT_STATUS_LABELS[evStatus]}
                    </Badge>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSaved(ev)}
                    aria-label={isSaved ? `Remove ${ev.title} from My Events` : `Save ${ev.title} to My Events`}
                    aria-pressed={isSaved}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)]/15 text-[var(--text)] hover:bg-[var(--bg-alt)]"
                  >
                    {isSaved ? (
                      <BookmarkCheck className="h-5 w-5 text-[var(--magenta-text)]" aria-hidden="true" />
                    ) : (
                      <Bookmark className="h-5 w-5" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <h2 className="mt-3 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                  {ev.title}
                </h2>
                <p className="mt-1 text-sm font-medium text-[var(--text-muted)]">{ev.tagline}</p>

                <div className="mt-4 space-y-1.5 text-xs text-[var(--text-muted)]">
                  <p className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-[var(--blue-text)]" aria-hidden="true" />
                    <span>
                      Day {ev.day}
                      {ev.timeDisplay ? ` · ${ev.timeDisplay}` : ""}
                    </span>
                  </p>
                  {ev.venue ? (
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-[var(--magenta-text)]" aria-hidden="true" />
                      <span>{ev.venue}</span>
                    </p>
                  ) : null}
                  <p className="flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 text-[var(--teal)]" aria-hidden="true" />
                    <span>
                      {ev.mode === "solo"
                        ? "Solo"
                        : ev.mode === "team"
                          ? `Team (${ev.teamSize.min}–${ev.teamSize.max})`
                          : `Solo / Team (${ev.teamSize.min}–${ev.teamSize.max})`}
                    </span>
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-strong)]/10 pt-4">
                  <Link
                    href={`/events/${ev.slug}`}
                    className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--blue-text)] hover:underline"
                  >
                    <span>Rules &amp; details</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  {ev.rulebooks && ev.rulebooks.length > 0 ? (
                    <a
                      href={ev.rulebooks[0]?.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--bg-alt)] px-3.5 py-1.5 text-xs font-bold text-[var(--text)] hover:bg-[var(--blue)] hover:text-[var(--cream)]"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Rulebook PDF</span>
                    </a>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
