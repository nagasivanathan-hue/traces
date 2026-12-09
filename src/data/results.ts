export interface EventWinner {
  position: 1 | 2 | 3;
  participantOrTeam: string;
  college: string;
  points: number;
}

export interface EventResultRecord {
  eventSlug: string;
  eventTitle: string;
  categorySlug: string;
  published: boolean;
  winners: EventWinner[];
}

export interface CollegeStanding {
  college: string;
  points: number;
  gold: number;
  silver: number;
  bronze: number;
}

/**
 * Results are published only after administrator approval. Never generate fake results.
 */
export const resultsData: EventResultRecord[] = [];
