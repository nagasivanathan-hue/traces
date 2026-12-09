export type SlotStatus =
  | "upcoming"
  | "live"
  | "completed"
  | "delayed"
  | "cancelled";

export interface ScheduleSlot {
  id: string;
  day: 1 | 2;
  startIso: string;
  endIso: string;
  timeDisplay: string;
  title: string;
  club?: string;
  categorySlug?: string;
  venue?: string;
  eventSlug?: string;
  highlight?: boolean;
  statusOverride?: "delayed" | "cancelled";
}

export const scheduleData: ScheduleSlot[] = [
  /* ---------- DAY 1 · Saturday, 23 January 2027 ---------- */
  {
    id: "d1-registration",
    day: 1,
    startIso: "2027-01-23T08:30:00+05:30",
    endIso: "2027-01-23T10:00:00+05:30",
    timeDisplay: "08:30 – 10:00 AM",
    title: "Registration & Check-in",
    venue: "College Entrance",
    highlight: true,
  },
  {
    id: "d1-one-man-show",
    day: 1,
    startIso: "2027-01-23T09:30:00+05:30",
    endIso: "2027-01-23T11:30:00+05:30",
    timeDisplay: "09:30 AM",
    title: "One Man Show (Monoact)",
    club: "Drama",
    categorySlug: "theatre-and-stage",
    venue: "Civil Seminar Hall",
    eventSlug: "one-man-show",
  },
  {
    id: "d1-face-painting",
    day: 1,
    startIso: "2027-01-23T10:00:00+05:30",
    endIso: "2027-01-23T12:00:00+05:30",
    timeDisplay: "10:00 AM",
    title: "Face Painting",
    club: "Fine Arts",
    categorySlug: "fine-arts",
    venue: "B Halls",
    eventSlug: "face-painting",
  },
  {
    id: "d1-3-pic-story",
    day: 1,
    startIso: "2027-01-23T10:00:00+05:30",
    endIso: "2027-01-23T12:00:00+05:30",
    timeDisplay: "10:00 AM",
    title: "3 Pic Story",
    club: "Photons",
    categorySlug: "fine-arts",
    venue: "EEE Seminar Hall",
    eventSlug: "3-pic-story",
  },
  {
    id: "d1-solo-singing",
    day: 1,
    startIso: "2027-01-23T10:00:00+05:30",
    endIso: "2027-01-23T12:30:00+05:30",
    timeDisplay: "10:00 AM",
    title: "Solo Singing",
    club: "Music",
    categorySlug: "music-and-dance",
    venue: "KS Auditorium",
    eventSlug: "solo-singing",
  },
  {
    id: "d1-movie-verse",
    day: 1,
    startIso: "2027-01-23T10:30:00+05:30",
    endIso: "2027-01-23T12:30:00+05:30",
    timeDisplay: "10:30 AM",
    title: "Movie Verse",
    club: "Visual Arts",
    categorySlug: "fine-arts",
    venue: "IT Seminar Hall",
    eventSlug: "movie-verse",
  },
  {
    id: "d1-literary-escape-room",
    day: 1,
    startIso: "2027-01-23T10:30:00+05:30",
    endIso: "2027-01-23T13:00:00+05:30",
    timeDisplay: "10:30 AM",
    title: "The Literary Escape Room",
    club: "English",
    categorySlug: "literary-competitions",
    venue: "CSE Seminar Hall",
    eventSlug: "the-literary-escape-room",
  },
  {
    id: "d1-think-like-eleven",
    day: 1,
    startIso: "2027-01-23T11:00:00+05:30",
    endIso: "2027-01-23T13:30:00+05:30",
    timeDisplay: "11:00 AM",
    title: "Think Like Eleven",
    club: "Quizzard",
    categorySlug: "other-competitions",
    venue: "Mechanical Seminar Hall",
    eventSlug: "think-like-eleven",
  },
  {
    id: "d1-unvoiced",
    day: 1,
    startIso: "2027-01-23T12:00:00+05:30",
    endIso: "2027-01-23T14:30:00+05:30",
    timeDisplay: "12:00 PM",
    title: "UNVOICED (Mime)",
    club: "Drama",
    categorySlug: "theatre-and-stage",
    venue: "KK Auditorium",
    eventSlug: "unvoiced",
  },
  {
    id: "d1-dynamix",
    day: 1,
    startIso: "2027-01-23T13:30:00+05:30",
    endIso: "2027-01-23T15:30:00+05:30",
    timeDisplay: "1:30 PM",
    title: "DYNAMIX (Western Group Dance)",
    club: "Dance",
    categorySlug: "music-and-dance",
    venue: "Open Auditorium",
    eventSlug: "dynamix",
  },
  {
    id: "d1-wall-painting",
    day: 1,
    startIso: "2027-01-23T15:00:00+05:30",
    endIso: "2027-01-23T17:30:00+05:30",
    timeDisplay: "3:00 PM",
    title: "Wall Painting",
    club: "Fine Arts",
    categorySlug: "fine-arts",
    venue: "B Halls",
    eventSlug: "wall-painting",
  },
  {
    id: "d1-group-singing",
    day: 1,
    startIso: "2027-01-23T15:00:00+05:30",
    endIso: "2027-01-23T17:00:00+05:30",
    timeDisplay: "3:00 PM",
    title: "Group Singing",
    club: "Music",
    categorySlug: "music-and-dance",
    venue: "KK Auditorium",
    eventSlug: "group-singing",
  },
  {
    id: "d1-kaviarangam",
    day: 1,
    startIso: "2027-01-23T15:00:00+05:30",
    endIso: "2027-01-23T17:30:00+05:30",
    timeDisplay: "3:00 PM",
    title: "கவியரங்கம் (Tamil Mandram Flagship Event)",
    club: "Tamil",
    categorySlug: "literary-competitions",
    venue: "KS Auditorium",
    eventSlug: "kaviarangam",
  },
  {
    id: "d1-dj-concert",
    day: 1,
    startIso: "2027-01-23T16:30:00+05:30",
    endIso: "2027-01-23T19:30:00+05:30",
    timeDisplay: "4:30 – 7:30 PM",
    title: "DJ / Concert",
    venue: "Main Stage",
    highlight: true,
  },

  /* ---------- DAY 2 · Sunday, 24 January 2027 ---------- */
  {
    id: "d2-instrumentals",
    day: 2,
    startIso: "2027-01-24T09:00:00+05:30",
    endIso: "2027-01-24T11:30:00+05:30",
    timeDisplay: "9:00 AM",
    title: "Instrumentals",
    club: "Music",
    categorySlug: "music-and-dance",
    venue: "Open Auditorium",
    eventSlug: "instrumentals",
  },
  {
    id: "d2-taletrix",
    day: 2,
    startIso: "2027-01-24T10:00:00+05:30",
    endIso: "2027-01-24T13:00:00+05:30",
    timeDisplay: "10:00 AM",
    title: "TALETRIX (Drama)",
    club: "Drama",
    categorySlug: "theatre-and-stage",
    venue: "KK Auditorium",
    eventSlug: "taletrix",
  },
  {
    id: "d2-word-rush",
    day: 2,
    startIso: "2027-01-24T10:00:00+05:30",
    endIso: "2027-01-24T12:30:00+05:30",
    timeDisplay: "10:00 AM",
    title: "The Word Rush",
    club: "English",
    categorySlug: "literary-competitions",
    venue: "CSE Seminar Hall",
    eventSlug: "the-word-rush",
  },
  {
    id: "d2-symmetry",
    day: 2,
    startIso: "2027-01-24T10:00:00+05:30",
    endIso: "2027-01-24T12:00:00+05:30",
    timeDisplay: "10:00 AM",
    title: "Symmetry",
    club: "Photons",
    categorySlug: "fine-arts",
    venue: "EEE Seminar Hall",
    eventSlug: "symmetry",
  },
  {
    id: "d2-frame-by-frame",
    day: 2,
    startIso: "2027-01-24T10:30:00+05:30",
    endIso: "2027-01-24T12:00:00+05:30",
    timeDisplay: "10:30 AM",
    title: "Frame by Frame",
    club: "Visual Arts",
    categorySlug: "fine-arts",
    venue: "A Halls",
    eventSlug: "frame-by-frame",
  },
  {
    id: "d2-connect-x",
    day: 2,
    startIso: "2027-01-24T11:00:00+05:30",
    endIso: "2027-01-24T13:30:00+05:30",
    timeDisplay: "11:00 AM",
    title: "Connect X",
    club: "Quizzard",
    categorySlug: "other-competitions",
    venue: "Mechanical Seminar Hall",
    eventSlug: "connect-x",
  },
  {
    id: "d2-paper-dressing",
    day: 2,
    startIso: "2027-01-24T12:00:00+05:30",
    endIso: "2027-01-24T13:30:00+05:30",
    timeDisplay: "12:00 PM",
    title: "Paper Dressing",
    club: "Fine Arts",
    categorySlug: "fine-arts",
    venue: "B Halls",
    eventSlug: "paper-dressing",
  },
  {
    id: "d2-tarang",
    day: 2,
    startIso: "2027-01-24T12:00:00+05:30",
    endIso: "2027-01-24T14:00:00+05:30",
    timeDisplay: "12:00 PM",
    title: "TARANG (Eastern Group Dance)",
    club: "Dance",
    categorySlug: "music-and-dance",
    venue: "Open Auditorium",
    eventSlug: "tarang",
  },
  {
    id: "d2-man-vasanai",
    day: 2,
    startIso: "2027-01-24T13:30:00+05:30",
    endIso: "2027-01-24T16:30:00+05:30",
    timeDisplay: "1:30 PM",
    title: "மண் வாசனை (Speech, Poetry, Essay & Pandiyargalin Pudhaiyal)",
    club: "Tamil",
    categorySlug: "literary-competitions",
    venue: "KS Auditorium",
    eventSlug: "man-vasanai",
  },
  {
    id: "d2-groovex",
    day: 2,
    startIso: "2027-01-24T14:30:00+05:30",
    endIso: "2027-01-24T16:30:00+05:30",
    timeDisplay: "2:30 PM",
    title: "GROOVEX (Western Solo Dance)",
    club: "Dance",
    categorySlug: "music-and-dance",
    venue: "Open Auditorium",
    eventSlug: "groovex",
  },
  {
    id: "d2-valedictory",
    day: 2,
    startIso: "2027-01-24T17:00:00+05:30",
    endIso: "2027-01-24T18:00:00+05:30",
    timeDisplay: "5:00 – 6:00 PM",
    title: "Valedictory Ceremony",
    venue: "Main Stage",
    highlight: true,
  },
];

export function computeSlotStatus(
  slot: ScheduleSlot,
  now: Date = new Date()
): SlotStatus {
  if (slot.statusOverride) {
    return slot.statusOverride;
  }
  const startMs = Date.parse(slot.startIso);
  const endMs = Date.parse(slot.endIso);
  const nowMs = now.getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    return "upcoming";
  }
  if (nowMs < startMs) return "upcoming";
  if (nowMs <= endMs) return "live";
  return "completed";
}
