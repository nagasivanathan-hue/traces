"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Check,
  FileText,
  Filter,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  User,
  Users,
  X,
} from "lucide-react";
import { Badge, Card, Chip, EmptyState, Input, useToast } from "@/components/ui";
import { MAX_EVENTS_PER_PARTICIPANT } from "@/config/pricing";
import { siteConfig } from "@/config/site";
import {
  EVENT_STATUS_LABELS,
  getEventStatus,
  type EventItem,
  type EventLifecycleStatus,
} from "@/data/events";
import {
  evaluateEventRegistrationAvailability,
  formatRemainingUntilClose,
  type ParticipationModeChoice,
} from "@/lib/deadlines";
import { formatEventPrizeSummary } from "@/lib/prizes";
import { useRegistrationBucket } from "@/lib/registration-bucket";
import { analyzeScheduleConflicts } from "@/lib/shortlist";
import { useShortlist } from "@/lib/useShortlist";

export interface EventsExplorerClientProps {
  events: EventItem[];
  initialCategorySlug?: string;
  hideCategoryFilter?: boolean;
}

type TypeFilter = "all" | "individual" | "group";
type ExplorerTab = "filters" | "results";

function formatEventDateDisplay(day: 1 | 2): string {
  return day === 2 ? "Day 2 · 24 Jan 2027" : "Day 1 · 23 Jan 2027";
}

function getClassificationLabel(ev: EventItem): string {
  if (ev.mode === "solo") return "Individual";
  if (ev.mode === "team") return `Group · ${ev.teamSize.min}–${ev.teamSize.max}`;
  return `Individual or Group · ${ev.teamSize.min}–${ev.teamSize.max}`;
}

export function EventsExplorerClient({
  events,
  initialCategorySlug = "all",
  hideCategoryFilter = false,
}: EventsExplorerClientProps) {
  const { pushToast } = useToast();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const readStateFromParams = (params: URLSearchParams) => {
    const dayParam = params.get("day");
    const typeParam = params.get("type");
    const tabParam = params.get("tab");
    const sortParam = params.get("sort");
    return {
      tab: (tabParam === "filters" ? "filters" : "results") as ExplorerTab,
      query: params.get("q") ?? "",
      categorySlug: hideCategoryFilter
        ? initialCategorySlug
        : (params.get("category") ?? initialCategorySlug),
      dayFilter: (dayParam === "1" ? 1 : dayParam === "2" ? 2 : "all") as "all" | 1 | 2,
      typeFilter: (typeParam === "individual" || typeParam === "group" ? typeParam : "all") as TypeFilter,
      clubFilter: params.get("club") ?? "all",
      venueFilter: params.get("venue") ?? "all",
      statusFilter: (params.get("status") ?? "all") as "all" | EventLifecycleStatus,
      sortBy: (sortParam === "alpha-asc" || sortParam === "alpha-desc" ? sortParam : "schedule") as
        | "schedule"
        | "alpha-asc"
        | "alpha-desc",
      onlySaved: params.get("saved") === "1",
    };
  };

  const initial = readStateFromParams(new URLSearchParams(searchParams?.toString() ?? ""));
  const [activeTab, setActiveTab] = useState<ExplorerTab>(initial.tab);
  const [query, setQuery] = useState(initial.query);
  const [categorySlug, setCategorySlug] = useState(initial.categorySlug);
  const [dayFilter, setDayFilter] = useState<"all" | 1 | 2>(initial.dayFilter);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>(initial.typeFilter);
  const [clubFilter, setClubFilter] = useState<string>(initial.clubFilter);
  const [venueFilter, setVenueFilter] = useState<string>(initial.venueFilter);
  const [statusFilter, setStatusFilter] = useState<"all" | EventLifecycleStatus>(initial.statusFilter);
  const [sortBy, setSortBy] = useState<"schedule" | "alpha-asc" | "alpha-desc">(initial.sortBy);
  const [onlySaved, setOnlySaved] = useState(initial.onlySaved);
  const [hybridModeBySlug, setHybridModeBySlug] = useState<Record<string, ParticipationModeChoice>>({});

  const { savedSlugs, toggleSlug } = useShortlist();
  const { entries: bucketEntries, slugs: bucketSlugs, addItem, removeItem } = useRegistrationBucket();

  const filtersTabRef = useRef<HTMLButtonElement | null>(null);
  const resultsTabRef = useRef<HTMLButtonElement | null>(null);

  // Sync URL query params on filter/tab changes without full reload
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (activeTab !== "results") params.set("tab", activeTab);
    if (query.trim()) params.set("q", query.trim());
    if (!hideCategoryFilter && categorySlug !== "all") params.set("category", categorySlug);
    if (dayFilter !== "all") params.set("day", String(dayFilter));
    if (typeFilter !== "all") params.set("type", typeFilter);
    if (clubFilter !== "all") params.set("club", clubFilter);
    if (venueFilter !== "all") params.set("venue", venueFilter);
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (sortBy !== "schedule") params.set("sort", sortBy);
    if (onlySaved) params.set("saved", "1");

    const qs = params.toString();
    const targetUrl = qs ? `${pathname}?${qs}` : pathname;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (targetUrl !== currentUrl) {
      window.history.replaceState(null, "", targetUrl);
    }
  }, [
    activeTab,
    query,
    categorySlug,
    dayFilter,
    typeFilter,
    clubFilter,
    venueFilter,
    statusFilter,
    sortBy,
    onlySaved,
    hideCategoryFilter,
    pathname,
  ]);

  // Support browser back/forward navigation
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onPopState = () => {
      const next = readStateFromParams(new URLSearchParams(window.location.search));
      setActiveTab(next.tab);
      setQuery(next.query);
      setCategorySlug(next.categorySlug);
      setDayFilter(next.dayFilter);
      setTypeFilter(next.typeFilter);
      setClubFilter(next.clubFilter);
      setVenueFilter(next.venueFilter);
      setStatusFilter(next.statusFilter);
      setSortBy(next.sortBy);
      setOnlySaved(next.onlySaved);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hideCategoryFilter, initialCategorySlug]);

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
      if (typeFilter === "individual" && ev.mode !== "solo" && ev.mode !== "both") return false;
      if (typeFilter === "group" && ev.mode !== "team" && ev.mode !== "both") return false;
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
    typeFilter,
    clubFilter,
    venueFilter,
    statusFilter,
    onlySaved,
    savedSlugs,
    query,
    sortBy,
  ]);

  const resetAllFilters = () => {
    setQuery("");
    if (!hideCategoryFilter) setCategorySlug("all");
    setDayFilter("all");
    setTypeFilter("all");
    setClubFilter("all");
    setVenueFilter("all");
    setStatusFilter("all");
    setSortBy("schedule");
    setOnlySaved(false);
  };

  const activeFilterChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; clear: () => void }> = [];
    if (query.trim()) {
      chips.push({ key: "q", label: `Search: "${query.trim()}"`, clear: () => setQuery("") });
    }
    if (!hideCategoryFilter && categorySlug !== "all") {
      const catName = siteConfig.categories.find((c) => c.slug === categorySlug)?.shortName ?? categorySlug;
      chips.push({ key: "cat", label: `Category: ${catName}`, clear: () => setCategorySlug("all") });
    }
    if (clubFilter !== "all") {
      chips.push({ key: "club", label: `Club: ${clubFilter}`, clear: () => setClubFilter("all") });
    }
    if (dayFilter !== "all") {
      chips.push({
        key: "day",
        label: dayFilter === 1 ? "Day 1 · 23 Jan" : "Day 2 · 24 Jan",
        clear: () => setDayFilter("all"),
      });
    }
    if (typeFilter !== "all") {
      chips.push({
        key: "type",
        label: typeFilter === "individual" ? "Individual" : "Group",
        clear: () => setTypeFilter("all"),
      });
    }
    if (venueFilter !== "all") {
      chips.push({ key: "venue", label: `Venue: ${venueFilter}`, clear: () => setVenueFilter("all") });
    }
    if (statusFilter !== "all") {
      chips.push({
        key: "status",
        label: `Status: ${EVENT_STATUS_LABELS[statusFilter]}`,
        clear: () => setStatusFilter("all"),
      });
    }
    if (onlySaved) {
      chips.push({ key: "saved", label: "My Events only", clear: () => setOnlySaved(false) });
    }
    return chips;
  }, [
    query,
    hideCategoryFilter,
    categorySlug,
    clubFilter,
    dayFilter,
    typeFilter,
    venueFilter,
    statusFilter,
    onlySaved,
  ]);

  const handleBucketAction = (ev: EventItem) => {
    const inBucket = bucketSlugs.includes(ev.slug);
    if (inBucket) {
      removeItem(ev.slug);
      pushToast(`Removed "${ev.title}" from Registration Bucket`, "info");
      return;
    }

    const chosenMode: ParticipationModeChoice =
      ev.mode === "team"
        ? "group"
        : ev.mode === "solo"
          ? "individual"
          : (hybridModeBySlug[ev.slug] ?? "individual");

    const availability = evaluateEventRegistrationAvailability(ev, { chosenMode });
    if (!availability.open) {
      pushToast(availability.reason ?? `Registration closed for ${ev.title}.`, "error");
      return;
    }

    const res = addItem(ev.slug, chosenMode);
    if (!res.ok) {
      pushToast(res.reason ?? `Maximum ${MAX_EVENTS_PER_PARTICIPANT} events reached.`, "warning");
      return;
    }
    pushToast(
      `Added "${ev.title}" (${bucketEntries.length + 1} of ${MAX_EVENTS_PER_PARTICIPANT}) to Registration Bucket`,
      "success"
    );
  };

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

      {/* Accessible Two-Tab Interface */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-xl)] border border-[var(--border-strong)]/35 bg-[var(--surface)] p-2.5 shadow-[var(--shadow-1)]">
        <div
          role="tablist"
          aria-label="Events explorer views"
          className="flex flex-wrap items-center gap-2"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "Home" || e.key === "End") {
              e.preventDefault();
              const nextTab: ExplorerTab =
                e.key === "Home"
                  ? "filters"
                  : e.key === "End"
                    ? "results"
                    : activeTab === "filters"
                      ? "results"
                      : "filters";
              setActiveTab(nextTab);
              if (nextTab === "filters") filtersTabRef.current?.focus();
              else resultsTabRef.current?.focus();
            }
          }}
        >
          <button
            ref={filtersTabRef}
            id="events-tab-filters"
            type="button"
            role="tab"
            aria-selected={activeTab === "filters"}
            aria-controls="events-panel-filters"
            tabIndex={activeTab === "filters" ? 0 : -1}
            onClick={() => setActiveTab("filters")}
            className={`inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] px-5 py-2 text-sm font-extrabold transition-colors ${
              activeTab === "filters"
                ? "bg-[var(--gold)] text-[var(--night)] shadow-[var(--shadow-1)]"
                : "text-[var(--ivory)] hover:bg-[var(--raised)]"
            }`}
          >
            <Filter className="h-4 w-4" aria-hidden="true" />
            <span>Filters</span>
            {activeFilterChips.length > 0 ? (
              <span className="rounded-full bg-[var(--maroon)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-bold text-[var(--cream)]">
                {activeFilterChips.length}
              </span>
            ) : null}
          </button>

          <button
            ref={resultsTabRef}
            id="events-tab-results"
            type="button"
            role="tab"
            aria-selected={activeTab === "results"}
            aria-controls="events-panel-results"
            tabIndex={activeTab === "results" ? 0 : -1}
            onClick={() => setActiveTab("results")}
            className={`inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] px-5 py-2 text-sm font-extrabold transition-colors ${
              activeTab === "results"
                ? "bg-[var(--gold)] text-[var(--night)] shadow-[var(--shadow-1)]"
                : "text-[var(--ivory)] hover:bg-[var(--raised)]"
            }`}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Results</span>
            <span
              data-testid="events-results-count-badge"
              className="rounded-full bg-[var(--night-deep)] px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-xs font-extrabold text-[var(--gold)]"
            >
              {filteredEvents.length}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 px-1">
          <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--gold)]">
            Bucket: {bucketEntries.length}/{MAX_EVENTS_PER_PARTICIPANT}
          </span>
          {activeFilterChips.length > 0 ? (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/45 px-3.5 py-1.5 text-xs font-bold text-[var(--ivory)] hover:border-[var(--gold)] hover:text-[var(--gold)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset filters</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Active Filter Summary Chips (always visible) */}
      {activeFilterChips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
          {activeFilterChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.clear}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--gold)]/45 bg-[var(--raised)] px-3 py-1 text-xs font-bold text-[var(--ivory)] hover:border-[var(--gold)]"
            >
              <span>{chip.label}</span>
              <X className="h-3.5 w-3.5 text-[var(--gold)]" aria-hidden="true" />
            </button>
          ))}
        </div>
      ) : null}

      {/* TAB 1: FILTERS */}
      <section
        id="events-panel-filters"
        role="tabpanel"
        aria-labelledby="events-tab-filters"
        hidden={activeTab !== "filters"}
        className="cream-surface rounded-[var(--radius-lg)] border border-[var(--ink)]/15 bg-[var(--cream)] p-5 text-[var(--ink)] shadow-[var(--shadow-1)] sm:p-7"
      >
        <div className="grid gap-5 md:grid-cols-12">
          <div className="md:col-span-6">
            <Input
              label="Search competitions"
              placeholder="Search by event name, club, venue, or rule..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {!hideCategoryFilter ? (
            <label className="flex flex-col gap-1.5 md:col-span-3">
              <span className="text-sm font-semibold text-[var(--ink)]">Category</span>
              <select
                aria-label="Filter by category"
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--ink)]/25 bg-white px-3 text-sm font-semibold text-[var(--ink)]"
              >
                <option value="all">All Categories</option>
                {siteConfig.categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.shortName}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <label className="flex flex-col gap-1.5 md:col-span-3">
            <span className="text-sm font-semibold text-[var(--ink)]">Day</span>
            <select
              aria-label="Filter by day"
              value={String(dayFilter)}
              onChange={(e) => {
                const v = e.target.value;
                setDayFilter(v === "1" ? 1 : v === "2" ? 2 : "all");
              }}
              className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--ink)]/25 bg-white px-3 text-sm font-semibold text-[var(--ink)]"
            >
              <option value="all">All Days</option>
              <option value="1">Day 1 · 23 Jan 2027</option>
              <option value="2">Day 2 · 24 Jan 2027</option>
            </select>
          </label>
        </div>

        {/* Club Selector */}
        <div className="mt-6 border-t border-[var(--ink)]/12 pt-5">
          <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-wider text-[var(--ink)]/75 uppercase">
            Club ({clubs.length} Clubs)
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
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
        </div>

        {/* Type, Venue, Status, Sort, Saved */}
        <div className="mt-6 grid gap-4 border-t border-[var(--ink)]/12 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-[var(--ink)]">Participation Type</span>
            <select
              aria-label="Filter by participation type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
              className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--ink)]/25 bg-white px-3 text-sm font-semibold text-[var(--ink)]"
            >
              <option value="all">All Types</option>
              <option value="individual">Individual (Solo / Hybrid)</option>
              <option value="group">Group (Team / Hybrid)</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-[var(--ink)]">Venue</span>
            <select
              aria-label="Filter competitions by venue"
              value={venueFilter}
              onChange={(e) => setVenueFilter(e.target.value)}
              className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--ink)]/25 bg-white px-3 text-sm font-semibold text-[var(--ink)]"
            >
              <option value="all">All Venues</option>
              {venues.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-[var(--ink)]">Status</span>
            <select
              aria-label="Filter competitions by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | EventLifecycleStatus)}
              className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--ink)]/25 bg-white px-3 text-sm font-semibold text-[var(--ink)]"
            >
              <option value="all">All Statuses</option>
              {(Object.keys(EVENT_STATUS_LABELS) as EventLifecycleStatus[]).map((st) => (
                <option key={st} value={st}>
                  {EVENT_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-[var(--ink)]">Sort Order</span>
            <select
              aria-label="Sort competitions"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "schedule" | "alpha-asc" | "alpha-desc")
              }
              className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--ink)]/25 bg-white px-3 text-sm font-semibold text-[var(--ink)]"
            >
              <option value="schedule">Schedule Order</option>
              <option value="alpha-asc">Alphabetical (A–Z)</option>
              <option value="alpha-desc">Alphabetical (Z–A)</option>
            </select>
          </label>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ink)]/12 pt-5">
          <div className="flex flex-wrap items-center gap-2">
            <Chip selected={onlySaved} tone="accent" onClick={() => setOnlySaved((v) => !v)}>
              My Events ({savedEvents.length})
            </Chip>
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ink)]/25 bg-white px-4 py-2 text-xs font-bold text-[var(--ink)] hover:bg-[var(--ink)]/5"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset filters</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab("results")}
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--maroon)] px-6 py-2.5 text-sm font-extrabold text-[var(--cream)] shadow-[var(--shadow-1)] hover:bg-[var(--maroon-bright)]"
          >
            <span>View {filteredEvents.length} Matching Events</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* TAB 2: RESULTS */}
      <section
        id="events-panel-results"
        role="tabpanel"
        aria-labelledby="events-tab-results"
        hidden={activeTab !== "results"}
      >
        {filteredEvents.length === 0 ? (
          <EmptyState
            icon={<Search className="h-6 w-6" aria-hidden="true" />}
            title="No matching competitions"
            description="No competitions matched your active filters. Reset filters or switch to the Filters tab to adjust."
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-semibold text-[var(--cream)]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Reset filters</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("filters")}
                  className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/45 px-5 py-2 text-sm font-semibold text-[var(--ivory)]"
                >
                  <span>Adjust Filters</span>
                </button>
              </div>
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((ev) => {
              const category = siteConfig.categories.find((c) => c.slug === ev.categorySlug);
              const isSaved = savedSlugs.includes(ev.slug);
              const inBucket = bucketSlugs.includes(ev.slug);
              const bucketFull = bucketEntries.length >= MAX_EVENTS_PER_PARTICIPANT && !inBucket;
              const evStatus = getEventStatus(ev);
              const selectedHybridMode = hybridModeBySlug[ev.slug] ?? "individual";
              const availability = evaluateEventRegistrationAvailability(ev, {
                chosenMode: ev.mode === "both" ? selectedHybridMode : undefined,
              });
              const prizeText = formatEventPrizeSummary(ev);
              const rulebookUrl = ev.rulebooks?.[0]?.url;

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
                      <Badge tone={!availability.open || evStatus === "registration_closed" ? "crimson" : "teal"}>
                        {!availability.open ? "Closed" : EVENT_STATUS_LABELS[evStatus]}
                      </Badge>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSaved(ev)}
                      aria-label={isSaved ? `Remove ${ev.title} from My Events` : `Save ${ev.title} to My Events`}
                      aria-pressed={isSaved}
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)]/20 text-[var(--text)] hover:bg-[var(--bg-alt)]"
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
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--blue-text)]" aria-hidden="true" />
                      <span>
                        {formatEventDateDisplay(ev.day)}
                        {ev.timeDisplay ? ` · ${ev.timeDisplay}` : ""}
                      </span>
                    </p>
                    {ev.venue ? (
                      <p className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--magenta-text)]" aria-hidden="true" />
                        <span>{ev.venue}</span>
                      </p>
                    ) : null}
                    <p className="flex items-center gap-2 font-semibold text-[var(--ivory)]">
                      {ev.mode === "solo" ? (
                        <User className="h-3.5 w-3.5 shrink-0 text-[var(--teal)]" aria-hidden="true" />
                      ) : (
                        <Users className="h-3.5 w-3.5 shrink-0 text-[var(--teal)]" aria-hidden="true" />
                      )}
                      <span>{getClassificationLabel(ev)}</span>
                    </p>
                    <p className="flex items-center gap-2 text-[var(--gold)]">
                      <Trophy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="font-semibold">{prizeText}</span>
                    </p>
                    {availability.closesAt ? (
                      <p className="text-[11px] text-[var(--dim)]">
                        {availability.open
                          ? `Closes: ${formatRemainingUntilClose(availability.closesAt)}`
                          : "Registration window closed"}
                      </p>
                    ) : null}
                  </div>

                  {ev.mode === "both" && !inBucket ? (
                    <div className="mt-3 flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-soft)] bg-[var(--night-deep)]/60 px-2.5 py-1.5 text-[11px]">
                      <span className="font-bold text-[var(--soft)]">Mode:</span>
                      <button
                        type="button"
                        onClick={() =>
                          setHybridModeBySlug((prev) => ({ ...prev, [ev.slug]: "individual" }))
                        }
                        className={`rounded-full px-2.5 py-0.5 font-bold ${
                          selectedHybridMode === "individual"
                            ? "bg-[var(--gold)] text-[var(--night)]"
                            : "text-[var(--soft)] hover:text-[var(--ivory)]"
                        }`}
                      >
                        Individual
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setHybridModeBySlug((prev) => ({ ...prev, [ev.slug]: "group" }))
                        }
                        className={`rounded-full px-2.5 py-0.5 font-bold ${
                          selectedHybridMode === "group"
                            ? "bg-[var(--gold)] text-[var(--night)]"
                            : "text-[var(--soft)] hover:text-[var(--ivory)]"
                        }`}
                      >
                        Group
                      </button>
                    </div>
                  ) : null}

                  <div className="mt-auto space-y-2.5 pt-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-strong)]/15 pt-4">
                      <Link
                        href={`/events/${ev.slug}`}
                        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--blue-text)] hover:underline"
                      >
                        <span>View details &amp; rulebook</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      {rulebookUrl ? (
                        <a
                          href={rulebookUrl}
                          download
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--bg-alt)] px-3.5 py-1.5 text-xs font-bold text-[var(--text)] hover:bg-[var(--blue)] hover:text-[var(--cream)]"
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Download Rulebook (PDF)</span>
                        </a>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      disabled={bucketFull || (!inBucket && !availability.open)}
                      onClick={() => handleBucketAction(ev)}
                      className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-pill)] px-4 py-2 text-xs font-extrabold transition-colors ${
                        inBucket
                          ? "border border-[var(--teal)] bg-[var(--teal-tint)] text-[var(--aqua)] hover:bg-[var(--raised)]"
                          : "bg-[var(--maroon)] text-[var(--cream)] hover:bg-[var(--maroon-bright)] disabled:cursor-not-allowed disabled:opacity-45"
                      }`}
                    >
                      {inBucket ? (
                        <>
                          <Check className="h-4 w-4" aria-hidden="true" />
                          <span>In bucket ✓ (Click to remove)</span>
                        </>
                      ) : !availability.open ? (
                        <span>Registration Closed</span>
                      ) : bucketFull ? (
                        <span>Bucket Full (4/{MAX_EVENTS_PER_PARTICIPANT})</span>
                      ) : (
                        <>
                          <Plus className="h-4 w-4" aria-hidden="true" />
                          <span>Add to bucket</span>
                        </>
                      )}
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
