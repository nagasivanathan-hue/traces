"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Phone, Users } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { sortEventsByTitle, withCoordinatorPhonePolicy } from "@/data/events";
import type { OrganiserMember } from "@/data/team";
import type { PublicEventItem, PublicStaffProfile } from "@/lib/public-data";

interface TeamGroupMember {
  id: string;
  name: string;
  badge?: string;
  role: string;
  department?: string | null;
  photoUrl?: string | null;
  phone?: string;
}

interface TeamGroup {
  id: string;
  title: string;
  subtitle: string;
  emptyNotice?: string;
  members: TeamGroupMember[];
}

export function TeamCarouselClient({
  members,
  staffProfiles = [],
  events = [],
}: {
  members: OrganiserMember[];
  staffProfiles?: PublicStaffProfile[];
  events?: PublicEventItem[];
}) {
  const students = members.filter((m) => m.group === "Students in Charge");
  const staticFaculty = members.filter((m) => m.group === "Faculty Coordinators");
  const publishedStaff: TeamGroupMember[] =
    staffProfiles.length > 0
      ? staffProfiles.map((p) => ({
          id: `db-staff-${p.id}`,
          name: p.name,
          role: p.designation,
          department: p.department,
          photoUrl: p.photoUrl,
        }))
      : staticFaculty.map((f) => ({
          id: f.id,
          name: f.name,
          role: f.role,
          department: f.department,
          photoUrl: f.photoUrl,
        }));

  const eventCoordinators = sortEventsByTitle(events).flatMap((ev) => {
    if (ev.coordinators.length > 0) {
      return withCoordinatorPhonePolicy(ev.coordinators).map((c, idx) => ({
        id: `${ev.slug}-${idx}`,
        name: c.name,
        badge: ev.title,
        role: `${c.role ? `${c.role} · ` : ""}${ev.club ? `${ev.club} Club` : "Event Coordinator"}`,
        photoUrl: c.photoUrl,
        phone: c.phone,
      }));
    }
    if (ev.coordinatorName) {
      return [
        {
          id: `${ev.slug}-db`,
          name: ev.coordinatorName,
          badge: ev.title,
          role: ev.club ? `${ev.club} Club` : "Event Coordinator",
          phone: ev.coordinatorContact ?? undefined,
        },
      ];
    }
    return [];
  });

  const groups: TeamGroup[] = [
    {
      id: "students",
      title: "Student Coordinators",
      subtitle: "Student Office Bearers leading TRACES’27 execution",
      members: students.map((s) => ({
        id: s.id,
        name: s.name,
        role: s.role,
        department: s.department,
        photoUrl: s.photoUrl,
        phone: s.phone,
      })),
    },
    {
      id: "faculty",
      title: "Staff Coordinators",
      subtitle: "Faculty & Staff advisors at TCE guiding Shristhi Cultural Association",
      emptyNotice:
        staffProfiles.length === 0
          ? "Additional staff coordinator profiles (Google Form 5): To be announced once reviewed and published by organisers."
          : undefined,
      members: publishedStaff,
    },
    ...(eventCoordinators.length > 0
      ? [
          {
            id: "event-coords",
            title: "Competition Coordinators",
            subtitle: "Student contacts listed across the official event rulebooks",
            members: eventCoordinators,
          },
        ]
      : []),
  ];

  const [groupIndex, setGroupIndex] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const activeGroup = groups[groupIndex] ?? groups[0]!;
  const selectGroup = (nextIdx: number) => {
    const safeIdx = ((nextIdx % groups.length) + groups.length) % groups.length;
    setGroupIndex(safeIdx);
    const nextGroup = groups[safeIdx];
    if (nextGroup) {
      setAnnouncement(`Showing group ${safeIdx + 1} of ${groups.length}: ${nextGroup.title}`);
    }
  };
  const prev = () => selectGroup(groupIndex - 1);
  const next = () => selectGroup(groupIndex + 1);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Organising team directory"
      onKeyDown={(e) => {
        if (showAll) return;
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          prev();
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          next();
        }
      }}
      className="space-y-8"
    >
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      {/* Group Selector Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-alt)] p-4 text-[var(--text)] shadow-[var(--shadow-1)] sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous team group"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-[var(--blue)] bg-[var(--surface-card)] text-[var(--blue-text)] transition-colors hover:bg-[var(--blue-tint)]"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="min-w-[12rem] text-center sm:min-w-[16rem]">
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-bold tracking-widest text-[var(--blue-text)] uppercase">
              Group {groupIndex + 1} of {groups.length}
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
              {activeGroup.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={next}
            aria-label="Next team group"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-[var(--blue)] bg-[var(--surface-card)] text-[var(--blue-text)] transition-colors hover:bg-[var(--blue-tint)]"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="inline-flex min-h-10 items-center rounded-[var(--radius-pill)] border-[1.5px] border-[var(--blue)] bg-[var(--surface-card)] px-4 py-1.5 text-xs font-bold text-[var(--blue-text)] transition-colors hover:bg-[var(--blue-tint)]"
        >
          {showAll ? "Show Carousel Group" : "View Full Directory"}
        </button>
      </div>

      {(showAll ? groups : [activeGroup]).map((grp) => (
        <section key={grp.id} className="space-y-4">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
              {grp.title}
            </h3>
            <p className="text-sm text-[var(--text-muted)]">{grp.subtitle}</p>
            {grp.emptyNotice ? (
              <p className="mt-2 inline-block rounded-[var(--radius-md)] border border-[var(--border-strong)]/12 bg-[var(--bg-alt)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)]">
                {grp.emptyNotice}
              </p>
            ) : null}
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {grp.members.map((m) => (
              <Card
                key={m.id}
                accentVar="var(--magenta)"
                className="flex flex-col items-center p-6 text-center"
              >
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--border-strong)]/40 bg-[var(--blue-tint)] text-[var(--blue-text)] shadow-[var(--shadow-1)]">
                  {m.photoUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={m.photoUrl}
                      alt={m.name}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <Users className="h-8 w-8 text-[var(--blue-text)]" aria-hidden="true" />
                  )}
                </div>
                <Badge tone="paper" className="mt-4">
                  {m.badge ?? grp.title}
                </Badge>
                <h4 className="mt-3 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                  {m.name}
                </h4>
                <p className="mt-1 text-sm text-[var(--text-muted)]">{m.role}</p>
                {m.department ? (
                  <p className="mt-0.5 text-xs font-medium text-[var(--text-muted)]">{m.department}</p>
                ) : null}
                {m.phone ? (
                  <a
                    href={`tel:${m.phone.replace(/\s+/g, "")}`}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--blue-text)] hover:underline"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{m.phone}</span>
                  </a>
                ) : null}
              </Card>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
