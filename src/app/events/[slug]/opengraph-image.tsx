import { siteConfig } from "@/config/site";
import { eventsData } from "@/data/events";
import { createTracesOgImage, getCategoryHex } from "@/lib/ogImage";

export const alt = `${siteConfig.name} 2027 Competition`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function EventSlugOgImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = siteConfig.categories.find((c) => c.slug === slug);
  if (category) {
    return createTracesOgImage({
      badge: `${siteConfig.name} 2027 · Event Category`,
      title: category.name,
      subtitle: category.tagline,
      accentHex: getCategoryHex(category.colorToken),
    });
  }

  const event = eventsData.find((e) => e.slug === slug);
  if (event) {
    const parent = siteConfig.categories.find((c) => c.slug === event.categorySlug);
    return createTracesOgImage({
      badge: `${parent?.name ?? siteConfig.name}${event.club ? ` · ${event.club} Club` : ""}`,
      title: event.title,
      subtitle: `${event.tagline} · Day ${event.day}${event.venue ? ` · ${event.venue}` : ""}`,
      accentHex: getCategoryHex(parent?.colorToken),
    });
  }

  return createTracesOgImage();
}
