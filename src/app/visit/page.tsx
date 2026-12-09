import type { Metadata } from "next";
import { CampusGuideView } from "@/components/campus/CampusGuideView";
import { siteConfig } from "@/config/site";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Visit & Campus Guide",
  description: `How to reach ${siteConfig.venueFull} for ${siteConfig.name} 2027 on ${siteConfig.dates.display}.`,
  path: "/visit",
});

export default function VisitPage() {
  return <CampusGuideView canonicalPath="/visit" />;
}
