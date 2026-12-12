export interface OrderDraftTeamMember {
  fullName: string;
  mobile: string;
  collegeName?: string;
}

export interface OrderDraftPayload {
  fullName: string;
  dob: string;
  mobile: string;
  email: string | null;
  collegeId: number | null;
  collegeOther: string | null;
  collegeName: string;
  department: string;
  yearOfStudy: string;
  eventSlugs: string[];
  teamName: string | null;
  teamMembers: OrderDraftTeamMember[];
  consentVersion: string;
}
