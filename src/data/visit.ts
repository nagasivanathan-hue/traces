export interface CampusZoneMarker {
  id: string;
  label: string;
  category: "stage" | "registration" | "help" | "food" | "parking" | "medical";
  xPercent: number;
  yPercent: number;
  note?: string;
}

export interface TravelBlock {
  mode: "rail" | "air" | "bus";
  title: string;
  details: string | null;
}

export interface VisitConfig {
  googleMapsUrl: string;
  enquiryHours: string | null;
  gateDetails: string | null;
  travel: TravelBlock[];
  nearbyStayNote: string | null;
  campusZones: CampusZoneMarker[];
}

/**
 * TODO(owner): Supply confirmed travel notes, gate entry instructions,
 * nearby stay options, enquiry hours, and verified campus zone coordinates.
 * Never state distances or ticket prices unless supplied by the owner.
 */
export const visitData: VisitConfig = {
  googleMapsUrl: "https://maps.google.com/?q=Thiagarajar+College+of+Engineering,+Madurai",
  enquiryHours: null,
  gateDetails: null,
  travel: [
    { mode: "rail", title: "By Rail", details: null },
    { mode: "air", title: "By Air", details: null },
    { mode: "bus", title: "By Bus & Local Transit", details: null },
  ],
  nearbyStayNote: null,
  campusZones: [],
};
