import type { ParticipationModeChoice } from "@/lib/deadlines";
import type { RegistrationGender } from "@/lib/participant-id";

export interface OrderDraftTeamMember {
  fullName: string;
  mobile: string;
  collegeName?: string;
}

export interface OrderDraftPayload {
  fullName: string;
  dob: string;
  mobile: string;
  gender: RegistrationGender;
  email: string | null;
  collegeId: number;
  collegeName: string;
  department: string;
  yearOfStudy: string;
  registerNumber?: string | null;
  photoPath?: string | null;
  existingParticipantId?: number | null;
  eventSlugs: string[];
  eventModes?: Record<string, ParticipationModeChoice>;
  teamName: string | null;
  teamMembers: OrderDraftTeamMember[];
  consentVersion: string;
}
