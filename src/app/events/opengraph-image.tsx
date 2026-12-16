import { siteConfig } from "@/config/site";
import { eventsData } from "@/data/events";
import { createTracesOgImage } from "@/lib/ogImage";

export const alt = `${siteConfig.name} — Events & Competitions (${eventsData.length} Competitions)`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function EventsOpenGraphImage() {
  return createTracesOgImage({
    badge: `${siteConfig.name} · ${siteConfig.categories.length} Cultural Clusters`,
    title: `${eventsData.length} Official Competitions`,
    subtitle: `${siteConfig.dates.display} · ${siteConfig.venueFull}`,
  });
}
