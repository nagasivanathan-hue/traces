export interface OrganiserMember {
  id: string;
  name: string;
  role: string;
  group?: "Faculty Coordinators" | "Students in Charge";
  department?: string;
  photoUrl?: string;
  phone?: string;
  instagramHandle?: string;
}

export const CLUB_NAMES = [
  "Dance",
  "Drama",
  "English",
  "Fine Arts",
  "Music",
  "Photons",
  "Quizzard",
  "Tamil",
  "Visual Arts",
] as const;

export type ClubName = (typeof CLUB_NAMES)[number];

export interface ClubRepresentative {
  id: number;
  club: string;
  name: string;
  designation: string;
  photoUrl: string | null;
  displayOrder: number;
  active: boolean;
}

export const DEFAULT_CLUB_REPRESENTATIVES: ClubRepresentative[] = CLUB_NAMES.map(
  (club, idx) => ({
    id: idx + 1,
    club,
    name: "To be announced",
    designation: `${club} Club Representative`,
    photoUrl: null,
    displayOrder: idx + 1,
    active: true,
  })
);

export const teamData: OrganiserMember[] = [
  {
    id: "faculty-pm-devie",
    name: "Dr. P. M. Devie",
    role: "Faculty Coordinator",
    group: "Faculty Coordinators",
  },
  {
    id: "faculty-c-vignesh",
    name: "Dr. C. Vignesh",
    role: "Faculty Coordinator",
    group: "Faculty Coordinators",
  },
  {
    id: "student-nagasivanathan",
    name: "Nagasivanathan S N",
    role: "Student Coordinator", // TODO(owner): confirm exact spelling & designation
    group: "Students in Charge",
    photoUrl: "/coordinators/nagasivanathan-sn.webp",
  },
  {
    id: "student-jishnu-dev",
    name: "Jishnu Dev U K",
    role: "Student Coordinator", // TODO(owner): confirm exact spelling & designation
    group: "Students in Charge",
  },
];
