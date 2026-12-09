export type SponsorTier =
  | "title"
  | "powered-by"
  | "associate"
  | "event"
  | "media"
  | "supporting";

export interface SponsorItem {
  id: string;
  name: string;
  tier: SponsorTier;
  logoUrl: string;
  websiteUrl?: string;
}

/**
 * TODO(owner): Supply confirmed sponsor names, tiers, logos, and prospectus PDF URL.
 */
export const sponsorsData: SponsorItem[] = [];

export const sponsorProspectusUrl: string | null = null;
