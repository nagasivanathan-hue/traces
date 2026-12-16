import { siteConfig } from "@/config/site";
import { teamData } from "@/data/team";

export interface AccommodationConfigData {
  coordinatorName: string;
  phoneDisplay: string;
  phoneTel: string;
  whatsappUrl: string;
  availabilityStatus: string | null;
  roomsNote: string | null;
  feeNote: string | null;
  checkinTimings: string | null;
  rules: string[];
  instructions: string[];
}

const studentCoordinator = teamData.find((m) => m.id === "student-nagasivanathan");

export const ACCOMMODATION_COORDINATOR_NAME =
  studentCoordinator?.name ?? "Nagasivanathan S N";
export const ACCOMMODATION_PHONE_DISPLAY = siteConfig.contact.enquiryPhone.display;
export const ACCOMMODATION_PHONE_TEL = siteConfig.contact.enquiryPhone.tel;
export const ACCOMMODATION_WHATSAPP_URL = `https://wa.me/${siteConfig.contact.enquiryPhone.e164.replace(/^\+/, "")}`;

export const DEFAULT_ACCOMMODATION_CONFIG: AccommodationConfigData = {
  coordinatorName: ACCOMMODATION_COORDINATOR_NAME,
  phoneDisplay: ACCOMMODATION_PHONE_DISPLAY,
  phoneTel: ACCOMMODATION_PHONE_TEL,
  whatsappUrl: ACCOMMODATION_WHATSAPP_URL,
  availabilityStatus: null, // To be announced
  roomsNote: null, // To be announced
  feeNote: null, // To be announced
  checkinTimings: null, // To be announced
  rules: [],
  instructions: [
    "Contact the Accommodation Coordinator via Call or WhatsApp using the official helpline buttons on this page.",
    "Share your Full Name, College Name, confirmed TRACES’27 Registration ID, and your arrival & departure dates.",
    "Carry your valid College ID card and Registration ID pass at campus check-in.",
    "Accommodation availability, room allocation, fee details, and check-in timings will be confirmed by the coordinator once announced.",
  ],
};
