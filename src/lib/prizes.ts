import { siteConfig } from "@/config/site";
import type { EventItem } from "@/data/events";

export interface ClusterPrizeSubtotal {
  categorySlug: string;
  categoryName: string;
  categoryShortName: string;
  cssVar: string;
  subtotalInr: number;
  eventsWithPrizesCount: number;
  totalEventsCount: number;
  displayLabel: string;
}

export interface PrizePoolSummary {
  totalInr: number;
  eventsWithPrizesCount: number;
  eventsMissingPrizesCount: number;
  totalEventsCount: number;
  isComplete: boolean;
  displayLabel: string;
  shortLabel: string;
  perCluster: ClusterPrizeSubtotal[];
}

export function formatInrAmount(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function hasEventPrizeData(ev: Pick<EventItem, "prizeFirst" | "prizeSecond" | "prizeThird">): boolean {
  return (
    (typeof ev.prizeFirst === "number" && ev.prizeFirst > 0) ||
    (typeof ev.prizeSecond === "number" && ev.prizeSecond > 0) ||
    (typeof ev.prizeThird === "number" && ev.prizeThird > 0)
  );
}

export function getEventPrizeTotal(
  ev: Pick<EventItem, "prizeFirst" | "prizeSecond" | "prizeThird">
): number {
  return (ev.prizeFirst ?? 0) + (ev.prizeSecond ?? 0) + (ev.prizeThird ?? 0);
}

export function formatEventPrizeSummary(
  ev: Pick<EventItem, "prizeFirst" | "prizeSecond" | "prizeThird" | "prizeNotes">
): string {
  if (!hasEventPrizeData(ev)) {
    return ev.prizeNotes?.trim() || "Prize details to be announced";
  }
  const parts: string[] = [];
  if (typeof ev.prizeFirst === "number" && ev.prizeFirst > 0) {
    parts.push(`1st ${formatInrAmount(ev.prizeFirst)}`);
  }
  if (typeof ev.prizeSecond === "number" && ev.prizeSecond > 0) {
    parts.push(`2nd ${formatInrAmount(ev.prizeSecond)}`);
  }
  if (typeof ev.prizeThird === "number" && ev.prizeThird > 0) {
    parts.push(`3rd ${formatInrAmount(ev.prizeThird)}`);
  }
  return parts.join(" · ");
}

export function computePrizePoolSummary(events: readonly EventItem[]): PrizePoolSummary {
  let totalInr = 0;
  let eventsWithPrizesCount = 0;

  for (const ev of events) {
    const evTotal = getEventPrizeTotal(ev);
    if (hasEventPrizeData(ev)) {
      eventsWithPrizesCount += 1;
      totalInr += evTotal;
    }
  }

  const totalEventsCount = events.length;
  const eventsMissingPrizesCount = Math.max(0, totalEventsCount - eventsWithPrizesCount);
  const isComplete = totalEventsCount > 0 && eventsMissingPrizesCount === 0;

  const displayLabel =
    totalInr <= 0
      ? "Prize details to be announced"
      : isComplete
        ? `${formatInrAmount(totalInr)} Total Prize Pool`
        : `${formatInrAmount(totalInr)}+ announced so far`;

  const shortLabel =
    totalInr <= 0
      ? "Prize TBA"
      : isComplete
        ? formatInrAmount(totalInr)
        : `${formatInrAmount(totalInr)}+`;

  const perCluster: ClusterPrizeSubtotal[] = siteConfig.categories.map((cat) => {
    const clusterEvents = events.filter((e) => e.categorySlug === cat.slug);
    let subtotalInr = 0;
    let withPrizes = 0;
    for (const ev of clusterEvents) {
      if (hasEventPrizeData(ev)) {
        withPrizes += 1;
        subtotalInr += getEventPrizeTotal(ev);
      }
    }
    const clusterComplete = clusterEvents.length > 0 && withPrizes === clusterEvents.length;
    const clusterLabel =
      subtotalInr <= 0
        ? "To be announced"
        : clusterComplete
          ? formatInrAmount(subtotalInr)
          : `${formatInrAmount(subtotalInr)}+ announced so far`;

    return {
      categorySlug: cat.slug,
      categoryName: cat.name,
      categoryShortName: cat.shortName,
      cssVar: cat.cssVar,
      subtotalInr,
      eventsWithPrizesCount: withPrizes,
      totalEventsCount: clusterEvents.length,
      displayLabel: clusterLabel,
    };
  });

  return {
    totalInr,
    eventsWithPrizesCount,
    eventsMissingPrizesCount,
    totalEventsCount,
    isComplete,
    displayLabel,
    shortLabel,
    perCluster,
  };
}
