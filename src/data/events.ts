import { isRegistrationClosed } from "@/config/site";

export type EventMode = "solo" | "team" | "both";

export type EventLifecycleStatus =
  | "upcoming"
  | "registration_open"
  | "registration_closed"
  | "check_in_open"
  | "event_ongoing"
  | "completed"
  | "results_published";

export const EVENT_STATUS_LABELS: Record<EventLifecycleStatus, string> = {
  upcoming: "Upcoming",
  registration_open: "Registration Open",
  registration_closed: "Registration Closed",
  check_in_open: "Check-in Open",
  event_ongoing: "Event Ongoing",
  completed: "Completed",
  results_published: "Results Published",
};

export interface EventCoordinator {
  name: string;
  phone?: string;
  photoUrl?: string;
  gender?: "male" | "female";
  role?: string;
}

/**
 * Enforces the TRACES event coordinator contact rule:
 * - Every coordinator keeps their name, photoUrl, gender, and role.
 * - At most ONE phone number is exposed per event.
 * - When an event has at least one boy coordinator with a phone number,
 *   ONLY that first boy coordinator's number is kept and all girls' (and extra boys') numbers are omitted.
 * - Otherwise (girls-only events), only the first coordinator's number is kept.
 */
export function withCoordinatorPhonePolicy(
  coordinators: readonly EventCoordinator[]
): EventCoordinator[] {
  const firstBoyIdx = coordinators.findIndex(
    (c) => c.gender === "male" && Boolean(c.phone)
  );
  const fallbackIdx = coordinators.findIndex((c) => Boolean(c.phone));
  const selectedIdx = firstBoyIdx !== -1 ? firstBoyIdx : fallbackIdx;

  return coordinators.map((c, idx) => ({
    name: c.name,
    photoUrl: c.photoUrl,
    gender: c.gender,
    role: c.role,
    ...(idx === selectedIdx && c.phone ? { phone: c.phone } : {}),
  }));
}

export interface EventRulebookLink {
  label: string;
  url: string;
}

export interface EventItem {
  slug: string;
  categorySlug: string;
  title: string;
  tagline: string;
  description: string;
  club?: string;
  mode: EventMode;
  teamSize: {
    min: number;
    max: number;
  };
  day: 1 | 2;
  startIso?: string;
  endIso?: string;
  timeDisplay?: string;
  venue?: string;
  format?: string;
  duration?: string;
  eligibility?: string;
  objectives?: string;
  requiredMaterials?: string[];
  disqualification?: string[];
  rules: string[];
  judgingCriteria?: string[];
  rulebooks?: EventRulebookLink[];
  coordinators: EventCoordinator[];
  feeInr?: number;
  prizeFirst?: number | null;
  prizeSecond?: number | null;
  prizeThird?: number | null;
  prizeNotes?: string | null;
  registrationClosesAt?: string | null;
  statusOverride?: EventLifecycleStatus;
}

export const eventsData: EventItem[] = [
  /* ---------- MUSIC & DANCE ---------- */
  {
    slug: "solo-singing",
    categorySlug: "music-and-dance",
    club: "Music",
    title: "Solo Singing",
    tagline: "Vocal showcase across any genre",
    description:
      "Sing a song of your choice across any genre—with or without karaoke—and captivate the judges with tone, pitch, clarity, and rhythm.",
    mode: "solo",
    teamSize: { min: 1, max: 1 },
    day: 1,
    startIso: "2027-01-23T10:00:00+05:30",
    endIso: "2027-01-23T12:30:00+05:30",
    timeDisplay: "10:00 AM",
    venue: "KS Auditorium",
    duration: "Maximum 3 minutes",
    rules: [
      "A duration of 3 minutes will be given to sing a song of the participant's own choice.",
      "Participants can sing a song in any genre, with or without karaoke.",
      "Songs must not contain offensive or explicit content.",
      "Participants are expected to maintain decorum on stage.",
      "Judges' decisions are final and binding.",
    ],
    judgingCriteria: [
      "Song choice",
      "Voice quality & tone",
      "Clarity",
      "Tempo, pitch & rhythm",
    ],
    rulebooks: [{ label: "Solo Singing Rulebook", url: "/rulebooks/solo-singing.pdf" }],
    coordinators: [],
    feeInr: 531,
  },
  {
    slug: "group-singing",
    categorySlug: "music-and-dance",
    club: "Music",
    title: "Group Singing",
    tagline: "Live Tamil group vocal harmony",
    description:
      "Perform one Tamil song or a medley of two songs live on stage with optional instruments and harmony.",
    mode: "team",
    teamSize: { min: 2, max: 8 },
    day: 1,
    startIso: "2027-01-23T15:00:00+05:30",
    endIso: "2027-01-23T17:00:00+05:30",
    timeDisplay: "3:00 PM",
    venue: "KK Auditorium",
    duration: "Maximum 3 minutes",
    rules: [
      "Each college is allowed to send only one team (up to 8 members).",
      "Teams may perform one song or a mix of two songs of their choice, ONLY in Tamil.",
      "The maximum performance time is 3 minutes.",
      "The performance must be completely live; pre-recorded music or vocals are not allowed.",
      "Songs can be sung with or without karaoke; musical instruments are allowed and must be brought by participants.",
      "Extra marks will be awarded for original songs or new tunes.",
    ],
    judgingCriteria: [
      "Harmony & coordination",
      "Song choice",
      "Clarity & pitch",
      "Original compositions (bonus)",
    ],
    rulebooks: [{ label: "Group Singing Rulebook", url: "/rulebooks/group-singing.pdf" }],
    coordinators: [],
    feeInr: 531,
  },
  {
    slug: "dynamix",
    categorySlug: "music-and-dance",
    club: "Dance",
    title: "DYNAMIX",
    tagline: "Western Group Dance",
    description:
      "Bring your crew together and take over the Open Auditorium stage with synchronized, high-energy Western group choreography.",
    mode: "team",
    teamSize: { min: 7, max: 15 },
    day: 1,
    startIso: "2027-01-23T13:30:00+05:30",
    endIso: "2027-01-23T15:30:00+05:30",
    timeDisplay: "1:30 PM",
    venue: "Open Auditorium",
    format: "2 Rounds (Online Video Prelim + Stage Final)",
    duration: "4–6 minutes",
    rules: [
      "Each college can register a maximum of one team (7 to 15 participants).",
      "Only Western dance styles with original choreography are permitted.",
      "Preliminary round requires an unedited single-take 720p+ MP4 video (4–6 minutes).",
      "The final stage performance must follow the preliminary choreography (minor improvements allowed).",
      "Teams must arrange their own costumes and props and submit music in MP3 format.",
      "Participants must report at least 1 hour before the event with valid college ID cards.",
    ],
    judgingCriteria: [
      "Choreography & Creativity (25%)",
      "Synchronization & Coordination (25%)",
      "Technique & Execution (20%)",
      "Stage Utilization & Formations (15%)",
      "Energy & Overall Impact (15%)",
    ],
    rulebooks: [{ label: "DYNAMIX Rulebook", url: "/rulebooks/dynamix.pdf" }],
    coordinators: withCoordinatorPhonePolicy([
      {
        name: "Madhumithaa P",
        phone: "+91 93639 26863",
        photoUrl: "/coordinators/madhumithaa-p.webp",
        gender: "female",
      },
      {
        name: "Jifan Jinersha J C",
        phone: "+91 94891 78700",
        photoUrl: "/coordinators/jifan-jinersha-jc.webp",
        gender: "female",
      },
      {
        name: "Valliyammai PL",
        phone: "+91 86108 95148",
        photoUrl: "/coordinators/valliyammai-pl.webp",
        gender: "female",
      },
    ]),
    feeInr: 531,
  },
  {
    slug: "instrumentals",
    categorySlug: "music-and-dance",
    club: "Music",
    title: "Instrumentals",
    tagline: "Live classical, western, and folk instrumental showcase",
    description:
      "Perform live on classical, western, or folk instruments—either solo or as a team—on the Open Auditorium stage.",
    mode: "both",
    teamSize: { min: 1, max: 8 },
    day: 2,
    startIso: "2027-01-24T09:00:00+05:30",
    endIso: "2027-01-24T11:30:00+05:30",
    timeDisplay: "9:00 AM",
    venue: "Open Auditorium",
    duration: "Maximum 3 minutes",
    rules: [
      "Participants may perform solo or as a team (one entry per category per college).",
      "Students must bring their own musical instruments (classical, western, or folk).",
      "Participants using electrical instruments must arrange their own amplifiers or required equipment.",
      "The maximum time limit is 3 minutes for each performance.",
      "The performance must be completely live and played by the participants.",
    ],
    rulebooks: [{ label: "Instrumentals Rulebook", url: "/rulebooks/instrumentals.pdf" }],
    coordinators: [],
    feeInr: 531,
  },
  {
    slug: "tarang",
    categorySlug: "music-and-dance",
    club: "Dance",
    title: "TARANG",
    tagline: "Eastern Group Dance",
    description:
      "Celebrate the richness of Indian classical, folk, and traditional dance forms through synchronized group choreography.",
    mode: "team",
    teamSize: { min: 7, max: 15 },
    day: 2,
    startIso: "2027-01-24T12:00:00+05:30",
    endIso: "2027-01-24T14:00:00+05:30",
    timeDisplay: "12:00 PM",
    venue: "Open Auditorium",
    format: "2 Rounds (Online Video Prelim + Stage Final)",
    duration: "4–6 minutes",
    rules: [
      "Each college can register a maximum of one team (7 to 15 participants).",
      "Indian classical, folk, and traditional dance styles with original choreography are permitted.",
      "Preliminary round requires an unedited single-take 720p+ MP4 video (4–6 minutes).",
      "The final stage performance must follow the preliminary choreography (minor improvements allowed).",
      "Teams must arrange their own costumes and props and submit music in MP3 format.",
    ],
    judgingCriteria: [
      "Choreography & Creativity (25%)",
      "Synchronization & Coordination (25%)",
      "Technique & Execution (20%)",
      "Stage Utilization & Formations (15%)",
      "Energy & Overall Impact (15%)",
    ],
    rulebooks: [{ label: "TARANG Rulebook", url: "/rulebooks/tarang.pdf" }],
    coordinators: withCoordinatorPhonePolicy([
      {
        name: "Janarthanan G",
        phone: "+91 88381 25229",
        photoUrl: "/coordinators/janarthanan-g.webp",
        gender: "male",
      },
      {
        name: "Uma Parvathi V",
        phone: "+91 93603 93846",
        photoUrl: "/coordinators/uma-parvathi-v.webp",
        gender: "female",
      },
      {
        name: "Gopika V",
        phone: "+91 93444 91108",
        photoUrl: "/coordinators/gopika-v.webp",
        gender: "female",
      },
    ]),
    feeInr: 531,
  },
  {
    slug: "groovex",
    categorySlug: "music-and-dance",
    club: "Dance",
    title: "GROOVEX",
    tagline: "Western Solo Dance",
    description:
      "Express your creativity, technique, and rhythm in a two-round Western solo dance competition.",
    mode: "solo",
    teamSize: { min: 1, max: 1 },
    day: 2,
    startIso: "2027-01-24T14:30:00+05:30",
    endIso: "2027-01-24T16:30:00+05:30",
    timeDisplay: "2:30 PM",
    venue: "Open Auditorium",
    format: "2 Rounds (Online Video Prelim + Stage Final)",
    duration: "Prelim 1–2 min · Final 2–3 min",
    rules: [
      "Maximum 2 participants per college.",
      "Only Western dance styles with original choreography are permitted.",
      "Preliminary round requires a single-take 720p+ MP4 video (1–2 minutes).",
      "Final stage performance duration must be between 2 to 3 minutes; music in MP3 format.",
      "Participants must arrange their own costumes and report 1 hour prior to the event.",
    ],
    judgingCriteria: [
      "Choreography & Originality (25%)",
      "Technique & Execution (25%)",
      "Musicality & Rhythm (20%)",
      "Creativity & Expression (15%)",
      "Stage Presence (15%)",
    ],
    rulebooks: [{ label: "GROOVEX Rulebook", url: "/rulebooks/groovex.pdf" }],
    coordinators: withCoordinatorPhonePolicy([
      {
        name: "Venkateshwaran G S",
        phone: "+91 99409 75286",
        photoUrl: "/coordinators/venkateshwaran-gs.webp",
        gender: "male",
      },
      {
        name: "Sri Rajarajeswari P",
        phone: "+91 94860 05789",
        photoUrl: "/coordinators/sri-rajarajeswari-p.webp",
        gender: "female",
      },
      {
        name: "Harsheta V",
        phone: "+91 83004 57985",
        photoUrl: "/coordinators/harsheta-v.webp",
        gender: "female",
      },
    ]),
    feeInr: 531,
  },

  /* ---------- THEATRE & STAGE PERFORMANCES ---------- */
  {
    slug: "one-man-show",
    categorySlug: "theatre-and-stage",
    club: "Drama",
    title: "One Man Show",
    tagline: "Monoact competition",
    description:
      "One performer, countless emotions, and a stage full of possibilities—command the spotlight solo by bringing multiple characters and a complete story to life.",
    mode: "solo",
    teamSize: { min: 1, max: 1 },
    day: 1,
    startIso: "2027-01-23T09:30:00+05:30",
    endIso: "2027-01-23T11:30:00+05:30",
    timeDisplay: "09:30 AM",
    venue: "Civil Seminar Hall",
    format: "Single round (Online & On-spot registration)",
    duration: "4–7 minutes",
    rules: [
      "Solo act with only one participant performing on stage; participants may choose their own theme.",
      "Performance duration must be between 4–7 minutes.",
      "Content must be original, appropriate, and created by the participant.",
      "Props, costumes, music, or sound effects may be used if submitted as instructed.",
      "Exceeding or falling short of the 4–7 minute limit may lead to deduction or disqualification.",
    ],
    rulebooks: [{ label: "One Man Show Rulebook", url: "/rulebooks/one-man-show.pdf" }],
    coordinators: withCoordinatorPhonePolicy([
      {
        name: "Yogeshwaran P",
        phone: "+91 86103 79445",
        photoUrl: "/coordinators/yogeshwaran-p.webp",
        gender: "male",
      },
      {
        name: "Shravan Krisshna E",
        phone: "+91 78458 20942",
        photoUrl: "/coordinators/shravan-krisshna-e.webp",
        gender: "male",
      },
      {
        name: "Jeya Pradeepa P",
        phone: "+91 87549 02561",
        photoUrl: "/coordinators/jeya-pradeepa-p.webp",
        gender: "female",
      },
      {
        name: "Sreemathi R PA",
        phone: "+91 86676 10063",
        photoUrl: "/coordinators/sreemathi-rpa.webp",
        gender: "female",
      },
    ]),
    feeInr: 531,
  },
  {
    slug: "unvoiced",
    categorySlug: "theatre-and-stage",
    club: "Drama",
    title: "UNVOICED",
    tagline: "Mime competition",
    description:
      "Transform silence into powerful storytelling through expressions, gestures, and coordinated physical theatre.",
    mode: "team",
    teamSize: { min: 5, max: 10 },
    day: 1,
    startIso: "2027-01-23T12:00:00+05:30",
    endIso: "2027-01-23T14:30:00+05:30",
    timeDisplay: "12:00 PM",
    venue: "KK Auditorium",
    format: "Single round (Online & On-spot registration)",
    duration: "10–20 minutes",
    rules: [
      "Group size must be between 5–10 participants; act duration must be 10 to 20 minutes.",
      "No dialogue is permitted, whether spoken or through audio.",
      "Props are strictly not allowed; face/body painting must be done before the event begins.",
      "Audio files and lighting requirements must be submitted during registration.",
      "No profanity, suggestive actions, obscenities, or nudity will be permitted.",
    ],
    rulebooks: [{ label: "UNVOICED Rulebook", url: "/rulebooks/unvoiced.pdf" }],
    coordinators: withCoordinatorPhonePolicy([
      {
        name: "N. Akshay",
        phone: "+91 90431 14526",
        photoUrl: "/coordinators/akshay-n.webp",
        gender: "male",
      },
      {
        name: "Mohammed Basith B",
        phone: "+91 63790 80015",
        photoUrl: "/coordinators/mohammed-basith-b.webp",
        gender: "male",
      },
      {
        name: "Shrimathi V",
        phone: "+91 75488 17210",
        photoUrl: "/coordinators/shrimathi-v.webp",
        gender: "female",
      },
      {
        name: "Hasvani K",
        phone: "+91 84899 85069",
        photoUrl: "/coordinators/hasvani-k.webp",
        gender: "female",
      },
      {
        name: "Yogalakshmi M",
        phone: "+91 63821 17712",
        photoUrl: "/coordinators/yogalakshmi-m.webp",
        gender: "female",
      },
    ]),
    feeInr: 531,
  },
  {
    slug: "taletrix",
    categorySlug: "theatre-and-stage",
    club: "Drama",
    title: "TALETRIX",
    tagline: "Tamil stage drama competition",
    description:
      "Bring original Tamil narratives, compelling dialogue, and ensemble stagecraft to life at KK Auditorium.",
    mode: "team",
    teamSize: { min: 2, max: 15 },
    day: 2,
    startIso: "2027-01-24T10:00:00+05:30",
    endIso: "2027-01-24T13:00:00+05:30",
    timeDisplay: "10:00 AM",
    venue: "KK Auditorium",
    format: "Single round (Online & On-spot registration)",
    duration: "10–20 minutes",
    rules: [
      "Drama must be between 10–20 minutes in duration and performed in Tamil.",
      "Troupe size is limited to a maximum of 15 members (including backstage members).",
      "Content must be original and created by the participants; themes are open.",
      "Participants must report 30 minutes prior to the event and submit audio files at registration.",
      "Fire, water, and breaking glass demonstrations are not permitted on stage.",
    ],
    rulebooks: [{ label: "TALETRIX Drama Rulebook", url: "/rulebooks/taletrix-drama.pdf" }],
    coordinators: withCoordinatorPhonePolicy([
      {
        name: "Prajin S",
        phone: "+91 76048 43113",
        photoUrl: "/coordinators/prajin-s.webp",
        gender: "male",
        role: "Dramatics",
      },
      {
        name: "Dinesh Kumaran K",
        phone: "+91 63811 41553",
        photoUrl: "/coordinators/dinesh-kumaran-k.webp",
        gender: "male",
      },
      {
        name: "Hariharan M",
        phone: "+91 86087 93848",
        photoUrl: "/coordinators/hariharan-m.webp",
        gender: "male",
      },
      {
        name: "Dharshini P",
        phone: "+91 72002 38292",
        photoUrl: "/coordinators/dharshini-p.webp",
        gender: "female",
      },
      {
        name: "Janani G M",
        phone: "+91 94880 55950",
        photoUrl: "/coordinators/janani-gm.webp",
        gender: "female",
      },
      {
        name: "Nishalee R",
        phone: "+91 76048 85492",
        photoUrl: "/coordinators/nishalee-r.webp",
        gender: "female",
      },
    ]),
    feeInr: 531,
  },

  /* ---------- FINE ARTS ---------- */
  {
    slug: "face-painting",
    categorySlug: "fine-arts",
    club: "Fine Arts",
    title: "Face Painting",
    tagline: "Transform a face into a living canvas",
    description:
      "Partner up (1 painter + 1 canvas) and craft an expressive, theme-driven artwork using materials supplied by the organisers.",
    mode: "team",
    teamSize: { min: 2, max: 2 },
    day: 1,
    startIso: "2027-01-23T10:00:00+05:30",
    endIso: "2027-01-23T12:00:00+05:30",
    timeDisplay: "10:00 AM",
    venue: "B Halls",
    format: "Single round",
    duration: "2 hours",
    rules: [
      "Each team must consist of exactly 2 members (1 painter and 1 canvas).",
      "The theme will be announced 15 minutes before the event; time limit is 2 hours.",
      "All paints, brushes, and materials are provided by the organisers; personal materials are not allowed.",
      "Only the face is permitted for painting.",
      "Using mobile phones, tablets, or printouts to copy designs is strictly prohibited.",
    ],
    judgingCriteria: [
      "Creativity",
      "Adherence to the theme",
      "Technical execution",
      "Clarity of concept explanation",
    ],
    rulebooks: [{ label: "Face Painting Rulebook", url: "/rulebooks/face-painting.pdf" }],
    coordinators: withCoordinatorPhonePolicy([
      {
        name: "Vennila P",
        phone: "+91 93846 74727",
        photoUrl: "/coordinators/vennila-p.webp",
        gender: "female",
      },
      {
        name: "Manasha S",
        phone: "+91 80986 60322",
        photoUrl: "/coordinators/manasha-s.webp",
        gender: "female",
      },
    ]),
    feeInr: 531,
  },
  {
    slug: "3-pic-story",
    categorySlug: "fine-arts",
    club: "Photons",
    title: "3 Pic Story",
    tagline: "Tell a story in three photographs",
    description:
      "Receive a prompt phrase on-spot and weave a visual narrative across 3 original photographs captured during the fest.",
    mode: "solo",
    teamSize: { min: 1, max: 1 },
    day: 1,
    startIso: "2027-01-23T10:00:00+05:30",
    endIso: "2027-01-23T12:00:00+05:30",
    timeDisplay: "10:00 AM",
    venue: "EEE Seminar Hall",
    rules: [
      "Individual event; offline registration at the Photography Stall (Open Auditorium) is mandatory.",
      "Participants receive a prompt/phrase and must submit 3 original photographs taken during the fest.",
      "AI-generated photos, watermarks, borders, and background modifications are strictly prohibited.",
      "JPEG or PNG format under 25 MB total, with EXIF data intact (any camera/phone allowed).",
      "Entries are submitted via the QR code at the Photography Stall.",
    ],
    judgingCriteria: [
      "Creativity",
      "Photography skills",
      "Relevance of the 3-photo sequence to the given phrase",
    ],
    rulebooks: [{ label: "3 Pic Story Rulebook", url: "/rulebooks/3-pic-story.pdf" }],
    coordinators: withCoordinatorPhonePolicy([
      {
        name: "Rakshith Manimaran",
        phone: "+91 63835 99511",
        photoUrl: "/coordinators/rakshith-manimaran.webp",
        gender: "male",
      },
      {
        name: "Hariraghavi S",
        phone: "+91 90807 56927",
        photoUrl: "/coordinators/hariraghavi-s.webp",
        gender: "female",
      },
    ]),
    feeInr: 531,
  },
  {
    slug: "movie-verse",
    categorySlug: "fine-arts",
    club: "Visual Arts",
    title: "Movie Verse",
    tagline: "On-the-spot cinema & visual arts challenge",
    description:
      "Form a 3-member squad and put your movie knowledge, speed, and visual recall to the test.",
    mode: "team",
    teamSize: { min: 3, max: 3 },
    day: 1,
    startIso: "2027-01-23T10:30:00+05:30",
    endIso: "2027-01-23T12:30:00+05:30",
    timeDisplay: "10:30 AM",
    venue: "IT Seminar Hall",
    format: "On the Spot",
    rules: [
      "Teams of 3 participants with a designated team name.",
      "Teams answer cinema and visual knowledge questions within the given time limit.",
      "Mobile phones and external assistance are strictly prohibited.",
      "Unanswered questions pass to the next team; tie-breaker rounds resolve tied scores.",
    ],
    rulebooks: [{ label: "Movie Verse Rulebook", url: "/rulebooks/movie-verse.pdf" }],
    coordinators: [],
    feeInr: 531,
  },
  {
    slug: "wall-painting",
    categorySlug: "fine-arts",
    club: "Fine Arts",
    title: "Wall Painting",
    tagline: "Large-scale collaborative mural art",
    description:
      "Sketch your concept in the preliminary round and bring a bold, theme-driven mural to life on an assigned campus wall.",
    mode: "team",
    teamSize: { min: 2, max: 4 },
    day: 1,
    startIso: "2027-01-23T15:00:00+05:30",
    endIso: "2027-01-23T17:30:00+05:30",
    timeDisplay: "3:00 PM",
    venue: "B Halls",
    format: "2 Rounds (30 min Prelim Sketch + 2.5 hr Wall Final)",
    duration: "Prelim 30 min · Final 2.5 hours",
    rules: [
      "Maximum 4 members per team; theme is revealed 15 minutes before the event.",
      "Round 1 (30 min): sketch the proposed mural design using provided materials.",
      "Round 2 (2.5 hr): paint the shortlisted preliminary design on the assigned wall.",
      "Only materials provided by the organisers are permitted; phones/tablets/printouts are prohibited.",
    ],
    judgingCriteria: [
      "Creativity and originality",
      "Visual appeal",
      "Adherence to the theme",
      "Overall impression",
    ],
    rulebooks: [{ label: "Wall Painting Rulebook", url: "/rulebooks/wall-painting.pdf" }],
    coordinators: withCoordinatorPhonePolicy([
      {
        name: "Shravandhika J",
        phone: "+91 87785 75681",
        photoUrl: "/coordinators/shravandhika-j.webp",
        gender: "female",
      },
      {
        name: "Nagarani P B",
        phone: "+91 99426 58398",
        photoUrl: "/coordinators/nagarani-pb.webp",
        gender: "female",
      },
    ]),
    feeInr: 531,
  },
  {
    slug: "symmetry",
    categorySlug: "fine-arts",
    club: "Photons",
    title: "Symmetry",
    tagline: "On-spot photography contest",
    description:
      "Capture mirror, radial, or architectural balance within campus during the shooting window using any camera or smartphone.",
    mode: "solo",
    teamSize: { min: 1, max: 1 },
    day: 2,
    startIso: "2027-01-24T10:00:00+05:30",
    endIso: "2027-01-24T12:00:00+05:30",
    timeDisplay: "10:00 AM",
    venue: "EEE Seminar Hall",
    rules: [
      "Individual event; offline registration at the Photography Stall (Open Auditorium) with valid college ID.",
      "Submit a maximum of 2 original photographs taken during the fest shooting window.",
      "Digitally mirroring, flipping, duplicating, AI-altering, or adding borders/watermarks is prohibited.",
      "JPEG or PNG under 25 MB with EXIF intact; submit original alongside basic post-processed edits.",
    ],
    judgingCriteria: [
      "Effective use of symmetry (mirror, radial, or reflection)",
      "Composition, framing & visual balance",
      "Creativity and originality",
      "Technical quality (focus, exposure, lighting, sharpness)",
    ],
    rulebooks: [{ label: "Symmetry Rulebook", url: "/rulebooks/symmetry.pdf" }],
    coordinators: withCoordinatorPhonePolicy([
      {
        name: "Sundar Srinath K",
        phone: "+91 63794 75654",
        photoUrl: "/coordinators/sundar-srinath-k.webp",
        gender: "male",
      },
      {
        name: "Abilash S",
        phone: "+91 86081 68706",
        photoUrl: "/coordinators/abilash-s.webp",
        gender: "male",
      },
    ]),
    feeInr: 531,
  },
  {
    slug: "frame-by-frame",
    categorySlug: "fine-arts",
    club: "Visual Arts",
    title: "Frame by Frame",
    tagline: "On-the-spot vertical reel making",
    description:
      "Shoot and edit an original 30–90 second vertical (9:16) reel around an on-spot theme within one hour.",
    mode: "team",
    teamSize: { min: 1, max: 6 },
    day: 2,
    startIso: "2027-01-24T10:30:00+05:30",
    endIso: "2027-01-24T12:00:00+05:30",
    timeDisplay: "10:30 AM",
    venue: "A Halls",
    format: "On the Spot",
    duration: "1 hour",
    rules: [
      "Team size up to 6 members; theme is announced on the spot.",
      "Reel duration must be 30 to 90 seconds in vertical format (9:16).",
      "Work must be original with no offensive or misleading content.",
      "Entries must be uploaded within the 1-hour deadline via the provided submission link.",
    ],
    judgingCriteria: [
      "Creativity",
      "Relevance to the theme",
      "Storytelling & originality",
      "Editing",
    ],
    rulebooks: [{ label: "Frame by Frame Rulebook", url: "/rulebooks/frame-by-frame.pdf" }],
    coordinators: withCoordinatorPhonePolicy([
      {
        name: "Harivardhan S",
        phone: "+91 78100 64759",
        photoUrl: "/coordinators/harivardhan-s.webp",
        gender: "male",
      },
    ]),
    feeInr: 531,
  },
  {
    slug: "paper-dressing",
    categorySlug: "fine-arts",
    club: "Fine Arts",
    title: "Paper Dressing",
    tagline: "Runway fashion sculpted from newspaper & craft",
    description:
      "Design and construct an original outfit directly on your team model using newspapers provided by the organisers and your own craft supplies.",
    mode: "team",
    teamSize: { min: 3, max: 4 },
    day: 2,
    startIso: "2027-01-24T12:00:00+05:30",
    endIso: "2027-01-24T13:30:00+05:30",
    timeDisplay: "12:00 PM",
    venue: "B Halls",
    format: "Single round (Open Theme)",
    duration: "75–90 minutes",
    rules: [
      "Each team must consist of 3–4 members (including the model wearing the outfit).",
      "Open theme; organisers provide newspaper only.",
      "Teams may bring plain colour papers, scissors, glue, tape, sticks, and craft tools.",
      "Pre-made flowers, crowns, accessories, or ready-made items are strictly prohibited.",
    ],
    judgingCriteria: [
      "Creativity",
      "Theme selection",
      "Design & appearance",
      "Time management & presentation",
    ],
    rulebooks: [{ label: "Paper Dressing Rulebook", url: "/rulebooks/paper-dressing.pdf" }],
    coordinators: withCoordinatorPhonePolicy([
      {
        name: "Mohammed Sameer",
        phone: "+91 63857 74085",
        photoUrl: "/coordinators/mohammed-sameer.webp",
        gender: "male",
      },
    ]),
    feeInr: 531,
  },

  /* ---------- LITERARY COMPETITIONS ---------- */
  {
    slug: "the-literary-escape-room",
    categorySlug: "literary-competitions",
    club: "English",
    title: "The Literary Escape Room",
    tagline: "Literature-inspired puzzle & riddle challenge",
    description:
      "Enter a timed literary puzzle room in teams of three, decode clues and riddles in sequence, and race the clock to crack the final answer.",
    mode: "team",
    teamSize: { min: 3, max: 3 },
    day: 1,
    startIso: "2027-01-23T10:30:00+05:30",
    endIso: "2027-01-23T13:00:00+05:30",
    timeDisplay: "10:30 AM",
    venue: "CSE Seminar Hall",
    rules: [
      "Each team must consist of exactly 3 registered participants.",
      "Teams solve English and literature-inspired puzzles in the intended sequence without skipping ahead.",
      "Mobile phones, smart watches, internet searches, and external notes are not permitted.",
      "Do not force locks or dismantle props; rankings are based on valid completion time.",
    ],
    rulebooks: [
      { label: "Literary Escape Room Rulebook", url: "/rulebooks/literary-escape-room.pdf" },
    ],
    coordinators: [],
    feeInr: 531,
  },
  {
    slug: "kaviarangam",
    categorySlug: "literary-competitions",
    club: "Tamil",
    title: "கவியரங்கம்",
    tagline: "Tamil Mandram Flagship Event · சொற்போர் (Tamil Oratory)",
    description:
      "Tamil Mandram flagship oratory event featuring சொற்போர்—deliver compelling original arguments in fluent Tamil within five minutes.",
    mode: "solo",
    teamSize: { min: 1, max: 1 },
    day: 1,
    startIso: "2027-01-23T15:00:00+05:30",
    endIso: "2027-01-23T17:30:00+05:30",
    timeDisplay: "3:00 PM",
    venue: "KS Auditorium",
    duration: "Maximum 5 minutes",
    rules: [
      "Maximum 3 individual participants per college.",
      "Choose one of the 3 official topics (Youth & Future, Artificial Intelligence: Threat or Opportunity?, Social Media: Connecting or Dividing?).",
      "Speaking limit is 5 minutes (warning bell at 4 minutes).",
      "Speech must be original and delivered in fluent, respectful Tamil.",
    ],
    judgingCriteria: [
      "Relevance & depth of thought",
      "Tamil fluency & vocabulary",
      "Pronunciation & clarity",
      "Stage confidence, body language & time management",
    ],
    rulebooks: [
      { label: "சொற்போர் (Speech Rulebook)", url: "/rulebooks/tamil-sorpor-speech.pdf" },
    ],
    coordinators: withCoordinatorPhonePolicy([
      {
        name: "அறிவானந்தபாண்டியன் அ",
        phone: "+91 93458 98941",
        photoUrl: "/coordinators/arivananthapandian-a.webp",
        gender: "male",
      },
      {
        name: "Venu Prasath M",
        phone: "+91 93608 81431",
        photoUrl: "/coordinators/venu-prasath-m.webp",
        gender: "male",
      },
    ]),
    feeInr: 531,
  },
  {
    slug: "the-word-rush",
    categorySlug: "literary-competitions",
    club: "English",
    title: "The Word Rush",
    tagline: "Five-station English language relay",
    description:
      "A fast-paced five-station relay testing vocabulary, lateral thinking, observation, and quick language execution under time pressure.",
    mode: "team",
    teamSize: { min: 3, max: 3 },
    day: 2,
    startIso: "2027-01-24T10:00:00+05:30",
    endIso: "2027-01-24T12:30:00+05:30",
    timeDisplay: "10:00 AM",
    venue: "CSE Seminar Hall",
    format: "5-Station Team Relay",
    rules: [
      "Each team must consist of exactly 3 registered participants.",
      "Teams must clear all 5 stations in exact prescribed sequence.",
      "Only the designated member may attempt each station unless group work is permitted.",
      "Mobile phones, smart watches, internet searches, and running between tables are prohibited.",
    ],
    rulebooks: [{ label: "The Word Rush Rulebook", url: "/rulebooks/the-word-rush.pdf" }],
    coordinators: [],
    feeInr: 531,
  },
  {
    slug: "man-vasanai",
    categorySlug: "literary-competitions",
    club: "Tamil",
    title: "மண் வாசனை",
    tagline: "Tamil Mandram · Poetry, Pure-Tamil Dialogue & Heritage Quiz",
    description:
      "Celebrate Tamil poetry, pure-Tamil conversational fluency, and cultural heritage across Tamil Mandram competitions.",
    mode: "both",
    teamSize: { min: 1, max: 3 },
    day: 2,
    startIso: "2027-01-24T13:30:00+05:30",
    endIso: "2027-01-24T16:30:00+05:30",
    timeDisplay: "1:30 PM",
    venue: "KS Auditorium",
    rules: [
      "கவிப்போமா (Poetry): Up to 3 participants per college; 60 minutes to compose original Tamil poetry on an on-spot topic.",
      "நற்றமிழ் நவில் (Situational Dialogue): Teams of 3 (up to 3 teams/college); perform spontaneous dialogue strictly in pure Tamil without English or Tanglish.",
      "தமிழோடு விளையாடு (Tamil Quiz & Word Find): Teams of 3 (up to 3 teams/college); Round 1 MCQ written test (30 min) + Round 2 3-min Tamil word-clue challenge.",
    ],
    rulebooks: [
      { label: "கவிப்போமா (Poetry)", url: "/rulebooks/tamil-kavipoma-poetry.pdf" },
      { label: "நற்றமிழ் நவில் (Pure Tamil Dialogue)", url: "/rulebooks/tamil-natramil-navil.pdf" },
      { label: "தமிழோடு விளையாடு (Tamil Quiz)", url: "/rulebooks/tamil-tamilodu-vilayadu.pdf" },
    ],
    coordinators: withCoordinatorPhonePolicy([
      {
        name: "Kayalvizhi M",
        phone: "+91 89460 81164",
        photoUrl: "/coordinators/kayalvizhi-m.webp",
        gender: "female",
        role: "கவிப்போமா",
      },
      {
        name: "Gopika R",
        phone: "+91 93443 69361",
        photoUrl: "/coordinators/gopika-r.webp",
        gender: "female",
        role: "தமிழோடு விளையாடு",
      },
    ]),
    feeInr: 531,
  },

  /* ---------- OTHER COMPETITIONS ---------- */
  {
    slug: "think-like-eleven",
    categorySlug: "other-competitions",
    club: "Quizzard",
    title: "Think Like Eleven",
    tagline: "Two-round clue & risk-vault quiz",
    description:
      "Battle 40 teams in Outsmart (progressive clue identification & logic traps) before the top 10 enter The Vault to wager Safe, Risk, or Danger.",
    mode: "team",
    teamSize: { min: 3, max: 3 },
    day: 1,
    startIso: "2027-01-23T11:00:00+05:30",
    endIso: "2027-01-23T13:30:00+05:30",
    timeDisplay: "11:00 AM",
    venue: "Mechanical Seminar Hall",
    format: "2 Rounds (Written Clue Prelim + The Vault Final)",
    rules: [
      "Teams of exactly 3 members; up to 40 teams in Round 1.",
      "Round 1 combines direct questions (+2) and 4-step progressive clue questions (+10/+7/+5/+3).",
      "Top 10 teams qualify for Round 2 (The Vault) with Round 1 scores carried forward.",
      "In Round 2, teams choose SAFE (+5/0), RISK (+10/−5), or DANGER (+20/−10) across 5 Vault categories.",
    ],
    rulebooks: [
      { label: "Think Like Eleven Rulebook", url: "/rulebooks/think-like-eleven.pdf" },
    ],
    coordinators: withCoordinatorPhonePolicy([
      {
        name: "Rithiyga S",
        phone: "+91 86374 66092",
        photoUrl: "/coordinators/rithiyga-s.webp",
        gender: "female",
      },
    ]),
    feeInr: 531,
  },
  {
    slug: "connect-x",
    categorySlug: "other-competitions",
    club: "Quizzard",
    title: "Connect X",
    tagline: "Auction-based strategy quiz challenge",
    description:
      "Start with 1,000 X-Points (XP), bid concealed amounts on Safe, Risk, or Danger topics, and finish with the highest XP balance.",
    mode: "team",
    teamSize: { min: 2, max: 3 },
    day: 2,
    startIso: "2027-01-24T11:00:00+05:30",
    endIso: "2027-01-24T13:30:00+05:30",
    timeDisplay: "11:00 AM",
    venue: "Mechanical Seminar Hall",
    format: "Auction Quiz with Special Rounds",
    rules: [
      "Each team starts with 1,000 virtual X-Points (XP) and cannot borrow or share XP.",
      "Minimum bids: SAFE (50 XP, 1× reward), RISK (100 XP, 2× reward), DANGER (150 XP, 3× reward).",
      "Only the highest bidder answers (20s/30s/40s); wrong answers lose the bid.",
      "Special rounds include Double or Nothing, Jackpot X, and Final X; mobile phones are prohibited.",
    ],
    rulebooks: [{ label: "Connect X Rulebook", url: "/rulebooks/connect-x.pdf" }],
    coordinators: withCoordinatorPhonePolicy([
      {
        name: "Prakatheswar A",
        phone: "+91 77088 64433",
        photoUrl: "/coordinators/prakatheswar-a.webp",
        gender: "male",
      },
    ]),
    feeInr: 531,
  },
];

export function sortEventsByTitle<T extends Pick<EventItem, "title">>(events: readonly T[]): T[] {
  const startsWithDigit = (title: string) => /^\d/.test(title.trim());
  return [...events].sort((a, b) => {
    const aNum = startsWithDigit(a.title);
    const bNum = startsWithDigit(b.title);
    if (aNum !== bNum) return aNum ? 1 : -1;
    return a.title.localeCompare(b.title, "en", { sensitivity: "base", numeric: true });
  });
}

export function getEventsCountByCategory(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const ev of eventsData) {
    counts[ev.categorySlug] = (counts[ev.categorySlug] ?? 0) + 1;
  }
  return counts;
}

export function getEventStatus(
  ev: Pick<EventItem, "statusOverride">,
  now: Date = new Date()
): EventLifecycleStatus {
  if (ev.statusOverride) {
    return ev.statusOverride;
  }
  if (isRegistrationClosed(now)) {
    return "registration_closed";
  }
  return "registration_open";
}
