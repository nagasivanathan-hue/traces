"use client";

import { useState } from "react";
import { Calculator, Minus, Plus } from "lucide-react";
import {
  BASE_FEE_PAISE,
  buildFeeShortLine,
  calculateRegistrationFeePaise,
  DEFAULT_MAX_EVENTS_PER_PARTICIPANT,
  EXTRA_EVENT_FEE_PAISE,
  formatInrFromPaise,
  INCLUDED_EVENTS,
} from "@/config/pricing";
import { Badge, Card } from "@/components/ui";

export interface FeeCalculatorProps {
  initialCount?: number;
  maxEvents?: number;
  gstInclusive?: boolean;
  title?: string;
  compact?: boolean;
}

export function FeeCalculator({
  initialCount = 1,
  maxEvents = DEFAULT_MAX_EVENTS_PER_PARTICIPANT,
  gstInclusive = false,
  title = "Registration Fee Calculator",
  compact = false,
}: FeeCalculatorProps) {
  const safeMax = Math.max(1, maxEvents);
  const [eventCount, setEventCount] = useState(() =>
    Math.min(safeMax, Math.max(1, initialCount))
  );

  const breakdown = calculateRegistrationFeePaise({
    eventCount,
    maxEvents: safeMax,
  });

  const extraEvents = Math.max(0, eventCount - INCLUDED_EVENTS);

  return (
    <Card
      accentVar="var(--gold)"
      className={compact ? "p-5" : "p-6 sm:p-7"}
      data-testid="fee-calculator"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge tone="gold">Transparent Tiered Fee</Badge>
          <h2 className="mt-2 flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)] sm:text-xl">
            <Calculator className="h-5 w-5 text-[var(--blue-text)]" aria-hidden="true" />
            <span>{title}</span>
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {buildFeeShortLine(gstInclusive)}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/15 bg-[var(--bg-alt)] p-1.5">
          <button
            type="button"
            aria-label="Decrease number of events"
            disabled={eventCount <= 1}
            onClick={() => setEventCount((c) => Math.max(1, c - 1))}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-card)] text-[var(--text)] shadow-xs transition hover:bg-[var(--blue-tint)] disabled:opacity-40"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <span
            data-testid="fee-calc-count"
            className="min-w-[6.5rem] text-center font-[family-name:var(--font-mono)] text-sm font-bold text-[var(--text)]"
          >
            {eventCount} {eventCount === 1 ? "event" : "events"}
          </span>
          <button
            type="button"
            aria-label="Increase number of events"
            disabled={eventCount >= safeMax}
            onClick={() => setEventCount((c) => Math.min(safeMax, c + 1))}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-card)] text-[var(--text)] shadow-xs transition hover:bg-[var(--blue-tint)] disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <dl className="mt-5 grid gap-3 border-t border-[var(--border-strong)]/10 pt-4 text-sm sm:grid-cols-3">
        <div className="rounded-[var(--radius-md)] bg-[var(--bg-alt)] px-3.5 py-2.5">
          <dt className="text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
            Base (up to {INCLUDED_EVENTS} events)
          </dt>
          <dd
            data-testid="fee-calc-base"
            className="mt-1 font-[family-name:var(--font-mono)] text-base font-bold text-[var(--text)]"
          >
            {formatInrFromPaise(BASE_FEE_PAISE)}
          </dd>
        </div>

        <div className="rounded-[var(--radius-md)] bg-[var(--bg-alt)] px-3.5 py-2.5">
          <dt className="text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
            Extra ({extraEvents} × {formatInrFromPaise(EXTRA_EVENT_FEE_PAISE)})
          </dt>
          <dd
            data-testid="fee-calc-extra"
            className="mt-1 font-[family-name:var(--font-mono)] text-base font-bold text-[var(--text)]"
          >
            {formatInrFromPaise(breakdown.extraFeePaise)}
          </dd>
        </div>

        <div className="rounded-[var(--radius-md)] border border-[var(--blue)]/25 bg-[var(--blue-tint)] px-3.5 py-2.5">
          <dt className="text-xs font-bold tracking-wider text-[var(--blue-text)] uppercase">
            Total Payable
          </dt>
          <dd
            data-testid="fee-calc-total"
            className="mt-1 font-[family-name:var(--font-mono)] text-xl font-extrabold text-[var(--blue-text)]"
          >
            {formatInrFromPaise(breakdown.totalPaise)}
          </dd>
        </div>
      </dl>
    </Card>
  );
}
