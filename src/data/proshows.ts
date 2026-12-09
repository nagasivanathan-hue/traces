export interface ProshowItem {
  id: string;
  title: string;
  performer?: string;
  tagline: string;
  description: string;
  day: 1 | 2;
  timeDisplay: string;
  venue: string;
  posterUrl?: string;
  confirmed: boolean;
}

/**
 * Only display confirmed proshows/performers.
 * Note: "DJ / Concert" (Day 1, 4:30 – 7:30 PM, Main Stage) and "Valedictory Ceremony"
 * are confirmed in the official schedule; guest artist lineups await organizer approval.
 */
export const proshowsData: ProshowItem[] = [];
