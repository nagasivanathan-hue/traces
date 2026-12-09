"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Phone, Users } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { eventsData } from "@/data/events";
import type { OrganiserMember } from "@/data/team";

interface TeamGroup {
  id: string;
  title: string;
  subtitle: string;
  members: Array<{
    id: string;
    name: string;
    role: string;
    phone?: string;
  }>;
}

export function TeamCarouselClient({ members }: { members: OrganiserMember[] }) {
  const students = members.filter((m) => m.group === "Students in Charge");
  const faculty = members.filter((m) => m.group === "Faculty Coordinators");
  const eventCoordinators = eventsData.flatMap((ev) =>
    ev.coordinators.map((c, idx) => ({
      id: `${ev.slug}-${idx}`,
      name: c.name,
      role: `${ev.title}${ev.club ? ` · ${ev.club} Club` : ""}`,
      phone: c.phone,
    }))
  );

  const groups: TeamGroup[] = [
    {
      id: "students",
      title: "Students in Charge",
      subtitle: "Student Office Bearers leading TRACES '27 execution",
      members: students.map((s) => ({ id: s.id, name: s.name, role: s.role })),
    },
    {
      id: "faculty",
      title: "Faculty Coordinators",
      subtitle: "Faculty advisors guiding Shristhi Cultural Association",
      members: faculty.map((f) => ({ id: f.id, name: f.name, role: f.role })),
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

  const activeGroup = groups[groupIndex] ?? groups[0]!;
  const prev = () => setGroupIndex((i) => (i - 1 + groups.length) % groups.length);
  const next = () => setGroupIndex((i) => (i + 1) % groups.length);

  return (
    <div className="space-y-8">
      {/* Group Selector Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--paper)] p-4 text-[var(--ink)] shadow-[var(--shadow-1)] sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous team group"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-[var(--blue)] bg-[var(--surface-card)] text-[var(--blue)] transition-colors hover:bg-[var(--blue-tint)]"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="min-w-[12rem] text-center sm:min-w-[16rem]">
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-bold tracking-widest text-[var(--blue)] uppercase">
              Group {groupIndex + 1} of {groups.length}
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--ink)]">
              {activeGroup.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={next}
            aria-label="Next team group"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-[var(--blue)] bg-[var(--surface-card)] text-[var(--blue)] transition-colors hover:bg-[var(--blue-tint)]"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="inline-flex min-h-10 items-center rounded-[var(--radius-pill)] border-[1.5px] border-[var(--blue)] bg-[var(--surface-card)] px-4 py-1.5 text-xs font-bold text-[var(--blue)] transition-colors hover:bg-[var(--blue-tint)]"
        >
          {showAll ? "Show Carousel Group" : "View Full Directory"}
        </button>
      </div>

      {(showAll ? groups : [activeGroup]).map((grp) => (
        <section key={grp.id} className="space-y-4">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--ink)]">
              {grp.title}
            </h3>
            <p className="text-sm text-[var(--muted)]">{grp.subtitle}</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {grp.members.map((m) => (
              <Card
                key={m.id}
                accentVar="var(--magenta)"
                className="flex flex-col items-center p-6 text-center"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-t-full rounded-b-[var(--radius-md)] border border-[var(--blue)]/25 bg-[var(--blue-tint)] text-[var(--blue)]">
                  <Users className="h-7 w-7 text-[var(--blue)]" aria-hidden="true" />
                </div>
                <Badge tone="paper" className="mt-4">
                  {grp.title}
                </Badge>
                <h4 className="mt-3 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--ink)]">
                  {m.name}
                </h4>
                <p className="mt-1 text-sm text-[var(--muted)]">{m.role}</p>
                {m.phone ? (
                  <a
                    href={`tel:${m.phone.replace(/\s+/g, "")}`}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--blue)] hover:underline"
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
