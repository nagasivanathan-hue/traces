"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { getEventsCountByCategory } from "@/data/events";

interface HighlightSlide {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  href: string;
  ctaLabel: string;
  accentVar: string;
}

export function HighlightsCarousel({
  enableRegistration = false,
}: {
  enableRegistration?: boolean;
}) {
  const counts = getEventsCountByCategory();
  const registerHref = enableRegistration ? "/register" : siteConfig.urls.registration;
  const slides: HighlightSlide[] = [
    {
      id: "music-dance",
      eyebrow: `${counts["music-and-dance"] ?? 0} Competitions`,
      title: "Music & Dance",
      description:
        "From Classical & Folk ensembles to Western Solo (GROOVEX) and Group Choreography — live vocals and stage energy at KS and Open Auditoriums.",
      href: "/events/music-and-dance",
      ctaLabel: "Explore Music & Dance",
      accentVar: "var(--magenta)",
    },
    {
      id: "theatre-stage",
      eyebrow: `${counts["theatre-and-stage"] ?? 0} Competitions`,
      title: "Theatre & Stage Performances",
      description:
        "Monoact (One Man Show), Street Play, and MIME bringing bold narrative performances to TCE stages across both festival days.",
      href: "/events/theatre-and-stage",
      ctaLabel: "Explore Theatre & Stage",
      accentVar: "var(--orange)",
    },
    {
      id: "fine-arts",
      eyebrow: `${counts["fine-arts"] ?? 0} Competitions`,
      title: "Fine Arts & Photography",
      description:
        "Visual craft spanning Charcoal Painting, Soap Carving, Face Painting, Glass Painting, Mehandi, Vegetable Carving, and 3 Pic Story.",
      href: "/events/fine-arts",
      ctaLabel: "Explore Fine Arts",
      accentVar: "var(--blue)",
    },
    {
      id: "literary",
      eyebrow: `${counts["literary-competitions"] ?? 0} Competitions`,
      title: "Literary Competitions",
      description:
        "Debate, Creative Writing, Movie Verse, and மண் வாசனை celebrating Tamil and English oratory, wit, and storytelling.",
      href: "/events/literary-competitions",
      ctaLabel: "Explore Literary Events",
      accentVar: "var(--teal)",
    },
    {
      id: "other-events",
      eyebrow: `${counts["other-competitions"] ?? 0} Competitions`,
      title: "Quizzing & Strategy",
      description:
        "Think Like Eleven and Connect X auction quiz rounds testing quick recall, strategy, and calm under pressure.",
      href: "/events/other-competitions",
      ctaLabel: "Explore Strategy Events",
      accentVar: "var(--purple)",
    },
    {
      id: "proshows-stage",
      eyebrow: "Main Stage Evenings",
      title: "DJ / Concert & Valedictory",
      description:
        "Converge at the Main Stage on Day 1 evening for high-energy music celebrations and return Day 2 for the grand Valedictory Ceremony.",
      href: "/proshows",
      ctaLabel: "View Proshows",
      accentVar: "var(--gold)",
    },
    {
      id: "participant-pass",
      eyebrow: "Tiered Event Registration",
      title: "Permanent TRACES ID & Personal Schedule",
      description:
        "Register online, receive your permanent TRACESTONE_27_XXXXXXXX ID, avoid schedule clashes automatically, and verify your status via ID & DOB lookup.",
      href: registerHref,
      ctaLabel: enableRegistration ? "Register Online" : "Open Registration Form",
      accentVar: "var(--magenta)",
    },
  ];

  const [index, setIndex] = useState(0);
  const current = slides[index] ?? slides[0]!;

  const prev = () => setIndex((i) => (i - 1 + slides.length) % slides.length);
  const next = () => setIndex((i) => (i + 1) % slides.length);

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex items-center gap-3 sm:gap-5">
        <button
          type="button"
          onClick={prev}
          aria-label="Previous highlight"
          className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[var(--blue)] bg-[var(--surface-card)] text-[var(--blue-text)] transition-colors hover:bg-[var(--blue-tint)]"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>

        <Card
          accentVar={current.accentVar}
          className="relative flex-1 overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6 text-left text-[var(--text)] shadow-[var(--shadow-2)] sm:p-10"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-6 bottom-2 font-[family-name:var(--font-display)] text-7xl font-black text-[var(--text)]/[0.04] select-none sm:text-8xl"
          >
            T
          </span>
          <div className="relative z-10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge tone="gold">{current.eyebrow}</Badge>
              <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-muted)]">
                {index + 1} / {slides.length}
              </span>
            </div>
            <h3 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)] sm:text-3xl">
              {current.title}
            </h3>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
              {current.description}
            </p>
            <div className="pt-2">
              <Link
                href={current.href}
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[linear-gradient(135deg,#FF2D9B,#FF8A1F,#FFC62E)] px-5 py-2 text-sm font-bold text-[var(--night)] font-extrabold shadow-[var(--shadow-magenta)] transition-colors hover:brightness-105"
              >
                <span>{current.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Card>

        <button
          type="button"
          onClick={next}
          aria-label="Next highlight"
          className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[var(--blue)] bg-[var(--surface-card)] text-[var(--blue-text)] transition-colors hover:bg-[var(--blue-tint)]"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Dot indicators */}
      <div className="mt-5 flex justify-center gap-2" role="tablist" aria-label="Highlights slides">
        {slides.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={idx === index}
            aria-label={`Highlight ${idx + 1}: ${s.title}`}
            onClick={() => setIndex(idx)}
            className={`h-2.5 rounded-full transition-all ${
              idx === index ? "w-8 bg-[var(--magenta-deep)]" : "w-2.5 bg-[var(--ink)]/25 hover:bg-[var(--raised)]/45"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
