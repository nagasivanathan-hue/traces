import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { eventsData } from "@/data/events";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.urls.site.replace(/\/$/, "");
  const now = new Date();

  const staticPaths = [
    { path: "/", priority: 1.0, changeFrequency: "weekly" as const },
    { path: "/events", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/schedule", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/explore", priority: 0.85, changeFrequency: "monthly" as const },
    { path: "/leaderboard", priority: 0.85, changeFrequency: "weekly" as const },
    { path: "/team", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/hospitality", priority: 0.85, changeFrequency: "monthly" as const },
    { path: "/accommodation", priority: 0.85, changeFrequency: "monthly" as const },
    { path: "/acknowledgements/music", priority: 0.65, changeFrequency: "monthly" as const },
    { path: "/acknowledgements/dance", priority: 0.65, changeFrequency: "monthly" as const },
    { path: "/proshows", priority: 0.85, changeFrequency: "weekly" as const },
    { path: "/campus", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/visit", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/results", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/lookup", priority: 0.75, changeFrequency: "monthly" as const },
    { path: "/register", priority: 0.85, changeFrequency: "weekly" as const },
    { path: "/login", priority: 0.6, changeFrequency: "monthly" as const },
    { path: "/about", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/contact", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/faq", priority: 0.7, changeFrequency: "monthly" as const },
    { path: "/sponsors", priority: 0.6, changeFrequency: "monthly" as const },
    { path: "/gallery", priority: 0.6, changeFrequency: "monthly" as const },
    { path: "/legal/code-of-conduct", priority: 0.4, changeFrequency: "yearly" as const },
    { path: "/legal/privacy", priority: 0.4, changeFrequency: "yearly" as const },
    { path: "/legal/terms", priority: 0.4, changeFrequency: "yearly" as const },
    { path: "/legal/refund", priority: 0.4, changeFrequency: "yearly" as const },
  ];

  const categoryPaths = siteConfig.categories.map((cat) => ({
    path: `/events/${cat.slug}`,
    priority: 0.8,
    changeFrequency: "weekly" as const,
  }));

  const eventPaths = eventsData.map((ev) => ({
    path: `/events/${ev.slug}`,
    priority: 0.7,
    changeFrequency: "weekly" as const,
  }));

  return [...staticPaths, ...categoryPaths, ...eventPaths].map((entry) => ({
    url: `${base}${entry.path}`,
    lastModified: now,
    changeFrequency: entry.changeFrequency,
    priority: entry.priority,
  }));
}
