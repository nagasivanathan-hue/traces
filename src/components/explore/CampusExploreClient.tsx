"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Calendar, Compass, MapPin, Search } from "lucide-react";
import { Badge, Card, Chip, Input } from "@/components/ui";
import { siteConfig } from "@/config/site";
import type { ScheduleSlot } from "@/data/schedule";
import { visitData } from "@/data/visit";
import type { PublicVenueItem } from "@/lib/public-data";

export interface CampusLocationNode {
  id: string;
  slug: string | null;
  name: string;
  zone: "Auditoriums" | "Seminar Halls" | "Halls & Blocks" | "Gates & Main Stage" | "Facilities";
  summary: string;
  locationNote?: string | null;
  photoUrl?: string | null;
  slots: ScheduleSlot[];
}

function classifyZone(venueName: string): CampusLocationNode["zone"] {
  const v = venueName.toLowerCase();
  if (v.includes("auditorium")) return "Auditoriums";
  if (v.includes("seminar")) return "Seminar Halls";
  if (v.includes("entrance") || v.includes("stage")) return "Gates & Main Stage";
  return "Halls & Blocks";
}

export function CampusExploreClient({
  slots,
  venues = [],
  initialVenue,
}: {
  slots: ScheduleSlot[];
  venues?: PublicVenueItem[];
  initialVenue?: string;
}) {
  const [query, setQuery] = useState("");
  const [zoneFilter, setZoneFilter] = useState<"All" | CampusLocationNode["zone"]>("All");

  const locations: CampusLocationNode[] = useMemo(() => {
    const byVenue = new Map<string, ScheduleSlot[]>();
    for (const s of slots) {
      if (!s.venue) continue;
      const list = byVenue.get(s.venue) ?? [];
      list.push(s);
      byVenue.set(s.venue, list);
    }

    const venueMetaMap = new Map(venues.map((v) => [v.name.toLowerCase(), v]));
    const venueNames = new Set<string>([
      ...venues.map((v) => v.name),
      ...Array.from(byVenue.keys()),
    ]);

    const venueNodes: CampusLocationNode[] = Array.from(venueNames).map((name) => {
      const venueSlots = byVenue.get(name) ?? [];
      const meta = venueMetaMap.get(name.toLowerCase());
      const slug =
        meta?.slug ||
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
      return {
        id: slug,
        slug,
        name,
        zone: classifyZone(name),
        summary:
          meta?.description ||
          `${venueSlots.length} scheduled festival ${
            venueSlots.length === 1 ? "session" : "sessions"
          } on TCE Campus.`,
        locationNote: meta?.locationNote ?? null,
        photoUrl: meta?.photoUrl ?? null,
        slots: venueSlots,
      };
    });

    const facilityNodes: CampusLocationNode[] = [
      {
        id: "help-desk",
        slug: null,
        name: "Registration & Help Desk",
        zone: "Facilities",
        summary:
          "Participant check-in (Day 1 · 08:30 AM), College ID card verification, and directional assistance near the College Entrance.",
        slots: [],
      },
      {
        id: "refreshments-water",
        slug: null,
        name: "Food Stalls & Drinking Water",
        zone: "Facilities",
        summary:
          "Designated campus refreshment counters and drinking water points along the main auditorium walkways during fest hours.",
        slots: [],
      },
      {
        id: "medical-first-aid",
        slug: null,
        name: "Medical & First-Aid Support",
        zone: "Facilities",
        summary: `Reachable immediately via any venue coordinator or the official helpline (${siteConfig.contact.enquiryPhone.display}).`,
        slots: [],
      },
    ];

    return [...venueNodes, ...facilityNodes];
  }, [slots, venues]);

  const defaultSelected =
    locations.find((l) => l.name.toLowerCase() === initialVenue?.toLowerCase()) ??
    locations[0] ??
    null;

  const [selectedId, setSelectedId] = useState<string>(defaultSelected?.id ?? "");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return locations.filter((loc) => {
      if (zoneFilter !== "All" && loc.zone !== zoneFilter) return false;
      if (!q) return true;
      const hay = `${loc.name} ${loc.zone} ${loc.slots.map((s) => s.title).join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [locations, query, zoneFilter]);

  const selected = locations.find((l) => l.id === selectedId) ?? filtered[0] ?? null;

  return (
    <div className="space-y-8">
      {/* Search & Zone Filters */}
      <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--border-strong)]/12 bg-[var(--bg-alt)] p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="w-full max-w-md">
            <Input
              label="Search campus venues or competitions"
              placeholder="e.g. KS Auditorium, Open Auditorium, Check-in…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <a
            href={visitData.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-semibold text-[var(--cream)]"
          >
            <MapPin className="h-4 w-4" aria-hidden="true" />
            <span>Open TCE in Google Maps</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-[var(--border-strong)]/10 pt-3">
          {(
            ["All", "Auditoriums", "Seminar Halls", "Halls & Blocks", "Gates & Main Stage", "Facilities"] as const
          ).map((z) => (
            <Chip key={z} selected={zoneFilter === z} onClick={() => setZoneFilter(z)}>
              {z}
            </Chip>
          ))}
        </div>
      </div>

      {/* Schematic Interactive Map Board + Selected Details */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="bg-[var(--bg-alt)] p-6 text-[var(--text)] lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-[var(--blue-text)]" aria-hidden="true" />
              <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
                Interactive Campus Venue Directory
              </h2>
            </div>
            <Badge tone="gold">Schematic View</Badge>
          </div>

          <p className="mt-2 text-xs text-[var(--text-muted)]">
            Select a venue pin below to view scheduled TRACES &apos;27 competitions and instructions.
            (Accurate GPS campus overlay map awaits organizer spatial data.)
          </p>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {filtered.length === 0 ? (
              <p className="col-span-2 py-6 text-center text-sm text-[var(--text-muted)]">
                No venues match your search.
              </p>
            ) : (
              filtered.map((loc) => {
                const isSelected = selected?.id === loc.id;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => setSelectedId(loc.id)}
                    aria-pressed={isSelected}
                    className={`flex items-start gap-2.5 rounded-[var(--radius-md)] border p-3 text-left transition-colors ${
                      isSelected
                        ? "border-[var(--blue)] bg-[var(--blue)] text-[var(--cream)] shadow-[var(--shadow-blue)]"
                        : "border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text)] hover:border-[var(--blue)] hover:bg-[var(--blue-tint)]"
                    }`}
                  >
                    <MapPin
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isSelected ? "text-[var(--gold)]" : "text-[var(--magenta-text)]"
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-[family-name:var(--font-display)] text-sm font-extrabold">
                        {loc.name}
                      </p>
                      <p
                        className={`text-xs ${
                          isSelected ? "text-[var(--cream)]" : "text-[var(--text-muted)]"
                        }`}
                      >
                        {loc.zone} ·{" "}
                        {loc.slots.length > 0
                          ? `${loc.slots.length} slot${loc.slots.length === 1 ? "" : "s"}`
                          : "Campus Facility"}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </Card>

        <Card accentVar="var(--teal)" className="flex flex-col p-6 lg:col-span-5">
          {selected ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge tone="teal">{selected.zone}</Badge>
                <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-muted)]">
                  TCE Madurai
                </span>
              </div>
              <h3 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
                {selected.name}
              </h3>
              <p className="mt-2 text-sm text-[var(--text-muted)]">{selected.summary}</p>
              {selected.slug ? (
                <div className="mt-3">
                  <Link
                    href={`/explore/${selected.slug}`}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-4 py-1.5 text-xs font-bold text-[var(--cream)]"
                  >
                    <span>Open Venue Detail Page</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              ) : null}

              {selected.slots.length > 0 ? (
                <div className="mt-5 space-y-2.5 border-t border-[var(--border-strong)]/10 pt-4">
                  <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--blue-text)] uppercase">
                    Scheduled Events at this Venue
                  </p>
                  <ul className="space-y-2">
                    {selected.slots.map((slot) => (
                      <li
                        key={slot.id}
                        className="rounded-[var(--radius-sm)] bg-[var(--bg-alt)] p-3 text-sm"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[var(--text)]">{slot.title}</span>
                          <Badge tone="ink">Day {slot.day}</Badge>
                        </div>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                          <Calendar className="h-3.5 w-3.5 text-[var(--blue-text)]" aria-hidden="true" />
                          <span>{slot.timeDisplay}</span>
                        </p>
                        {slot.eventSlug ? (
                          <Link
                            href={`/events/${slot.eventSlug}`}
                            className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-[var(--blue-text)] hover:underline"
                          >
                            <span>View rules</span>
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </Link>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
              <Search className="h-6 w-6 text-[var(--text-muted)]" aria-hidden="true" />
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Select any campus venue to inspect details.
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
