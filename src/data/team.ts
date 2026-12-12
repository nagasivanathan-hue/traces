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
  },
  {
    id: "student-jishnu-dev",
    name: "Jishnu Dev U K",
    role: "Student Coordinator", // TODO(owner): confirm exact spelling & designation
    group: "Students in Charge",
  },
  {
    id: "student-kiran-kishore",
    name: "K. Kiran Kishore",
    role: "Student Coordinator · TRACES",
    group: "Students in Charge",
    photoUrl: "/coordinators/kiran-kishore.webp",
    phone: "+91 63798 53363",
  },
];
