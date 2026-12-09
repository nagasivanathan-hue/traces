import type { Metadata } from "next";
import { CampusGuideView } from "@/components/campus/CampusGuideView";
import { siteConfig } from "@/config/site";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Campus Guide",
  description: `Navigate ${siteConfig.venueFull} during ${siteConfig.name} 2027 — auditoriums, check-in desk, facilities, and travel information.`,
  path: "/campus",
});

export default function CampusPage() {
  return <CampusGuideView canonicalPath="/campus" />;
}
