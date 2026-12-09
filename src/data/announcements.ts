export type AnnouncementSeverity = "info" | "important" | "urgent";

export interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  severity: AnnouncementSeverity;
  publishedAtIso: string;
  linkHref?: string;
  linkLabel?: string;
}

/**
 * Confirmed festival announcements. Leave empty until published by organizers.
 */
export const announcementsData: AnnouncementItem[] = [];
