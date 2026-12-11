"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, Sparkles, Trophy, Users } from "lucide-react";
import {
  BrushStroke,
  FolkBorder,
  HandPrint,
  PaintBlob,
  TornEdge,
  TracesWordmark,
} from "@/components/graphics";
import {
  Accordion,
  Badge,
  Button,
  Card,
  Checkbox,
  Chip,
  Countdown,
  Dialog,
  Drawer,
  EmptyState,
  Input,
  Marquee,
  QRCard,
  Ribbon,
  Select,
  Skeleton,
  Stat,
  Tabs,
  Textarea,
  Ticket,
  Timeline,
  useToast,
} from "@/components/ui";
import { siteConfig } from "@/config/site";

const PALETTE_SWATCHES = [
  { name: "Ivory", token: "--ivory" },
  { name: "Paper", token: "--paper" },
  { name: "Ink", token: "--ink" },
  { name: "Muted", token: "--muted" },
  { name: "Blue", token: "--blue" },
  { name: "Blue Hover", token: "--blue-hover" },
  { name: "Blue Tint", token: "--blue-tint" },
  { name: "Magenta", token: "--magenta" },
  { name: "Magenta Deep", token: "--magenta-deep" },
  { name: "Magenta Hover", token: "--magenta-hover" },
  { name: "Magenta Tint", token: "--magenta-tint" },
  { name: "Gold", token: "--gold" },
  { name: "Gold Light", token: "--gold-light" },
  { name: "Orange", token: "--orange" },
  { name: "Teal", token: "--teal" },
  { name: "Teal Deep", token: "--teal-deep" },
  { name: "Purple", token: "--purple" },
  { name: "Crimson", token: "--crimson" },
  { name: "Crimson Tint", token: "--crimson-tint" },
  { name: "Mint", token: "--mint" },
  { name: "Night", token: "--night" },
];

export function DesignSystemClient() {
  const { pushToast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [chipSelected, setChipSelected] = useState(true);
  const [inputValue, setInputValue] = useState("");
  const [agree, setAgree] = useState(false);

  return (
    <main className="min-h-screen bg-[var(--bg)] pb-20">
      <FolkBorder side="top" />

      <header className="border-b border-[var(--border-strong)]/12 bg-[var(--bg-alt)]/80 px-4 py-8 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Badge tone="blue">Phase 0</Badge>
              <Badge tone="magenta">Living Style Guide</Badge>
            </div>
            <h1 className="text-display-lg mt-2 text-[var(--text)]">
              TRACES 2027 Design System
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Tokens, typography, signature graphics, and interactive component states.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-5 py-2.5 text-sm font-semibold text-[var(--text)] hover:bg-[var(--blue)] hover:text-[var(--cream)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-16 px-4 pt-12 sm:px-8">
        {/* 1. Colours */}
        <section aria-labelledby="ds-colors">
          <h2 id="ds-colors" className="text-display-md text-[var(--text)]">
            1. Palette &amp; Tokens
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {PALETTE_SWATCHES.map((swatch) => (
              <div
                key={swatch.token}
                className="flex flex-col overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-strong)]/15 bg-[var(--bg)] shadow-[var(--shadow-1)]"
              >
                <div
                  style={{ backgroundColor: `var(${swatch.token})` }}
                  className="h-14 w-full border-b border-[var(--border-strong)]/10"
                />
                <div className="p-2.5 text-[var(--text)]">
                  <p className="text-xs font-bold">{swatch.name}</p>
                  <p className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                    {swatch.token}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Typography */}
        <section aria-labelledby="ds-type">
          <h2 id="ds-type" className="text-display-md text-[var(--text)]">
            2. Typography &amp; Tamil Fallback
          </h2>
          <Card className="mt-6 space-y-4">
            <p className="text-display-xl text-[var(--text)]">
              Display XL · Bricolage Grotesque
            </p>
            <p className="text-display-lg text-[var(--blue-text)]">
              Display LG · National Level Cultural Fest
            </p>
            <p className="font-[family-name:var(--font-script)] text-3xl text-[var(--magenta-text)]">
              Script · {siteConfig.tagline}
            </p>
            <p className="text-base leading-relaxed text-[var(--text)]">
              Body (Plus Jakarta Sans): {siteConfig.presentedBy} presents {siteConfig.name} at{" "}
              {siteConfig.college} ({siteConfig.since}). Tamil fallback check: பண்பாட்டுத் திருவிழா —
              கலை, இசை, நடனம்.
            </p>
            <p className="font-[family-name:var(--font-mono)] text-sm font-bold text-[var(--blue-text)]">
              Mono (JetBrains Mono): TRACES27-00001 · 23 &amp; 24 JAN 2027 · IST +05:30
            </p>
          </Card>
        </section>

        {/* 3. Signature Graphics */}
        <section aria-labelledby="ds-graphics">
          <h2 id="ds-graphics" className="text-display-md text-[var(--text)]">
            3. Signature Graphics
          </h2>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Card className="space-y-6">
              <div>
                <p className="mb-2 text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
                  TracesWordmark (Color)
                </p>
                <TracesWordmark className="max-w-md" />
              </div>
              <div>
                <p className="mb-2 text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
                  TracesWordmark (Mono)
                </p>
                <TracesWordmark variant="mono" className="max-w-sm" />
              </div>
              <div className="rounded-[var(--radius-md)] bg-[var(--ink)] p-4">
                <p className="mb-2 text-xs font-bold tracking-wider text-[var(--ivory)]/80 uppercase">
                  TracesWordmark (Reversed)
                </p>
                <TracesWordmark variant="reversed" className="max-w-sm" />
              </div>
            </Card>

            <Card className="space-y-6">
              <div>
                <p className="mb-2 text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
                  BrushStroke &amp; HandPrint Glyphs
                </p>
                <div className="flex flex-wrap items-center gap-4">
                  <BrushStroke>
                    <span className="font-[family-name:var(--font-script)] text-xl text-[var(--text)]">
                      {siteConfig.tagline}
                    </span>
                  </BrushStroke>
                  <HandPrint className="h-12 w-12 text-[var(--magenta)]" />
                  <HandPrint className="h-12 w-12 text-[var(--blue-text)]" />
                  <HandPrint className="h-12 w-12 text-[var(--teal)]" />
                </div>
              </div>

              <div>
                <p className="mb-3 text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
                  Category PaintBlobs
                </p>
                <div className="flex flex-wrap items-center gap-4">
                  {siteConfig.categories.map((cat) => (
                    <div key={cat.id} className="flex flex-col items-center gap-1.5 text-center">
                      <PaintBlob colorToken={cat.colorToken} iconName={cat.iconName} size="sm" />
                      <span className="text-xs font-semibold text-[var(--text)]">
                        {cat.shortName}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>

          <div className="mt-6 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-strong)]/12 bg-[var(--bg)]">
            <div className="p-4 text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
              TornEdge Divider &amp; FolkBorder
            </div>
            <TornEdge />
            <div className="bg-[var(--bg-alt)] p-4 text-sm text-[var(--text-muted)]">
              Surface transition via TornEdge SVG
            </div>
          </div>
        </section>

        {/* 4. Buttons, Badges & Chips */}
        <section aria-labelledby="ds-buttons">
          <h2 id="ds-buttons" className="text-display-md text-[var(--text)]">
            4. Buttons, Badges &amp; Chips (All States)
          </h2>
          <Card className="mt-6 space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" size="sm">
                Primary SM
              </Button>
              <Button variant="primary" size="md" leftIcon={<Sparkles className="h-4 w-4" />}>
                Primary MD
              </Button>
              <Button variant="primary" size="lg">
                Primary LG
              </Button>
              <Button variant="primary" loading>
                Loading
              </Button>
              <Button variant="primary" disabled>
                Disabled
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button variant="secondary">Secondary</Button>
              <Button variant="secondary" disabled>
                Secondary Disabled
              </Button>
              <Button variant="ghost">Ghost</Button>
              <Button
                variant="ghost"
                onClick={() => pushToast("Toast notification triggered!", "success")}
              >
                Trigger Toast
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="ink">Ink</Badge>
              <Badge tone="blue">Blue</Badge>
              <Badge tone="magenta">Magenta</Badge>
              <Badge tone="teal">Teal</Badge>
              <Badge tone="purple">Purple</Badge>
              <Badge tone="gold">Gold</Badge>
              <Badge tone="crimson">Crimson</Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Chip selected={chipSelected} onClick={() => setChipSelected((v) => !v)}>
                Toggleable Chip ({chipSelected ? "Selected" : "Idle"})
              </Chip>
              <Chip onRemove={() => pushToast("Chip removed", "info")}>Removable Chip</Chip>
              <Chip tone="crimson">Deadline Alert</Chip>
              <Chip disabled>Disabled Chip</Chip>
            </div>
          </Card>
        </section>

        {/* 5. Form Controls & States */}
        <section aria-labelledby="ds-forms">
          <h2 id="ds-forms" className="text-display-md text-[var(--text)]">
            5. Form Controls &amp; Validation States
          </h2>
          <Card className="mt-6 grid gap-5 sm:grid-cols-2">
            <Input
              label="Participant Name"
              placeholder="Enter full name"
              helperText="Default / interactive state"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              required
            />
            <Input
              label="College Email (Error State)"
              defaultValue="invalid-email"
              error="Please enter a valid email address"
            />
            <Input label="Disabled Field" defaultValue="TRACES27-00001" disabled />
            <Select
              label="Event Category"
              placeholder="Choose a category"
              options={siteConfig.categories.map((c) => ({ value: c.id, label: c.name }))}
              helperText="Reads directly from siteConfig.categories"
            />
            <Textarea
              label="Team Notes"
              placeholder="Stage requirements or props..."
              className="sm:col-span-2"
            />
            <Checkbox
              label="I accept the TRACES 2027 Code of Conduct and privacy policy"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
              error={!agree ? "Consent is required before submission" : undefined}
              className="sm:col-span-2"
            />
          </Card>
        </section>

        {/* 6. Interactive Surfaces (Tabs, Accordion, Dialog, Drawer) */}
        <section aria-labelledby="ds-overlays">
          <h2 id="ds-overlays" className="text-display-md text-[var(--text)]">
            6. Tabs, Accordion, Dialog &amp; Drawer
          </h2>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Card className="space-y-5">
              <Tabs
                ariaLabel="Schedule preview tabs"
                items={[
                  {
                    id: "day1",
                    label: "Day 1 · 23 Jan",
                    content: (
                      <Timeline
                        items={[
                          {
                            id: "open",
                            time: "09:00 IST",
                            title: "Inaugural Ceremony (Placeholder)",
                            subtitle: "Main Auditorium — sample Phase 0 timeline entry",
                            badge: <Badge tone="blue">Stage</Badge>,
                          },
                        ]}
                      />
                    ),
                  },
                  {
                    id: "day2",
                    label: "Day 2 · 24 Jan",
                    content: <Timeline items={[]} />,
                  },
                ]}
              />

              <div className="flex flex-wrap gap-3">
                <Button variant="secondary" onClick={() => setDialogOpen(true)}>
                  Open Dialog
                </Button>
                <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
                  Open Drawer
                </Button>
              </div>
            </Card>

            <Accordion
              items={[
                {
                  id: "q1",
                  question: "When is TRACES 2027 taking place?",
                  answer: `${siteConfig.dates.display} at ${siteConfig.venue}.`,
                },
                {
                  id: "q2",
                  question: "Who is presenting the festival?",
                  answer: `${siteConfig.presentedBy}, ${siteConfig.college} (Since ${siteConfig.since}).`,
                },
              ]}
            />
          </div>
        </section>

        {/* 7. Festival Showpieces, Empty & Loading States */}
        <section aria-labelledby="ds-fest">
          <h2 id="ds-fest" className="text-display-md text-[var(--text)]">
            7. Festival Primitives, Skeleton &amp; Empty States
          </h2>
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <Stat
              value={siteConfig.prizePool}
              label="Total Prize Pool"
              accent="var(--magenta-deep)"
              icon={<Trophy className="h-5 w-5" />}
            />
            <Stat
              value="2 Days"
              label={siteConfig.dates.display}
              accent="var(--blue)"
              icon={<Calendar className="h-5 w-5" />}
            />
            <Stat
              value="5 Categories"
              label="Intercollegiate Events"
              accent="var(--purple)"
              icon={<Users className="h-5 w-5" />}
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-6">
            <Ticket>
              <span className="font-[family-name:var(--font-display)] text-lg font-extrabold">
                {siteConfig.prizePool} PRIZE POOL
              </span>
            </Ticket>
            <Ribbon>
              <span>Registration Deadline:</span>
              <span className="text-[var(--red)]">
                {siteConfig.registrationDeadline.display}
              </span>
            </Ribbon>
            <Countdown targetIso={siteConfig.dates.startIso} />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <QRCard
              value={siteConfig.urls.registration}
              caption="SCAN TO REGISTER"
              ctaLabel="Open Registration"
            />
            <EmptyState
              title="Sponsors announcing soon"
              description="EmptyState primitive shown whenever a data-driven section has no owner-supplied items yet."
            />
            <Card className="space-y-3">
              <p className="text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
                Skeleton Loading State
              </p>
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-10 w-1/2" rounded="pill" />
            </Card>
          </div>

          <div className="mt-6 rounded-[var(--radius-lg)] border border-[var(--border-strong)]/12 bg-[var(--bg-alt)] p-4">
            <Marquee>
              {siteConfig.categories.map((cat) => (
                <span
                  key={cat.id}
                  className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/15 bg-[var(--bg)] px-4 py-2 text-sm font-bold text-[var(--text)]"
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: cat.cssVar }}
                    className="h-2.5 w-2.5 rounded-full"
                  />
                  {cat.name}
                </span>
              ))}
            </Marquee>
          </div>
        </section>
      </div>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Dialog Primitive"
        description="Accessible modal with Escape dismissal and focus management."
      >
        <p className="text-sm text-[var(--text-muted)]">
          Press Escape or click the close button to dismiss.
        </p>
        <div className="mt-6 flex justify-end">
          <Button onClick={() => setDialogOpen(false)}>Close</Button>
        </div>
      </Dialog>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Navigation Drawer"
      >
        <p className="text-sm text-[var(--text-muted)]">
          Mobile drawer primitive used for responsive navigation and shortlists.
        </p>
      </Drawer>
    </main>
  );
}
