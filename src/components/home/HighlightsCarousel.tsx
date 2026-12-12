"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { siteConfig } from "@/config/site";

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
  categoryCounts,
}: {
  enableRegistration?: boolean;
  categoryCounts?: Record<string, number>;
}) {
  const counts = categoryCounts ?? {};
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
      title: "Other Competitions",
      description:
        "Think Like Eleven and Connect X quiz rounds testing quick recall, teamwork, and calm under pressure.",
      href: "/events/other-competitions",
      ctaLabel: "Explore Other Competitions",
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
  const [paused, setPaused] = useState(false);
  const [hoveringOrFocused, setHoveringOrFocused] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const interactedRef = useRef(false);
  const current = slides[index] ?? slides[0]!;

  const goTo = (nextIdx: number, announce = true) => {
    const safeIdx = ((nextIdx % slides.length) + slides.length) % slides.length;
    setIndex(safeIdx);
    if (announce) {
      interactedRef.current = true;
      const target = slides[safeIdx];
      if (target) {
        setAnnouncement(`Slide ${safeIdx + 1} of ${slides.length}: ${target.title}`);
      }
    }
  };

  const prev = () => goTo(index - 1, true);
  const next = () => goTo(index + 1, true);

  useEffect(() => {
    if (paused || hoveringOrFocused) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, hoveringOrFocused, slides.length]);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Festival highlights"
      onMouseEnter={() => setHoveringOrFocused(true)}
      onMouseLeave={() => setHoveringOrFocused(false)}
      onFocusCapture={() => setHoveringOrFocused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setHoveringOrFocused(false);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          prev();
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          next();
        }
      }}
      className="mx-auto max-w-4xl"
    >
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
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
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--maroon)] px-5 py-2 text-sm font-extrabold text-[var(--cream)] shadow-[var(--shadow-1)] transition-colors hover:bg-[var(--maroon-bright)]"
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

      {/* Controls & Dot indicators (44px accessible hit targets) */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          aria-label={paused ? "Resume highlights rotation" : "Pause highlights rotation"}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/40 bg-[var(--surface-card)] px-3.5 py-1.5 text-xs font-bold text-[var(--text)] hover:border-[var(--amber)] hover:text-[var(--gold)]"
        >
          {paused ? (
            <>
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Play</span>
            </>
          ) : (
            <>
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pause</span>
            </>
          )}
        </button>

        <div className="flex flex-wrap justify-center gap-1" role="tablist" aria-label="Highlights slides">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={idx === index}
              aria-label={`Highlight ${idx + 1}: ${s.title}`}
              onClick={() => goTo(idx, true)}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full focus-visible:outline-offset-2"
            >
              <span
                aria-hidden="true"
                className={`block h-2.5 rounded-full transition-all ${
                  idx === index
                    ? "w-8 bg-[var(--amber)]"
                    : "w-2.5 bg-[var(--stone)]/45 hover:bg-[var(--gold)]/70"
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
