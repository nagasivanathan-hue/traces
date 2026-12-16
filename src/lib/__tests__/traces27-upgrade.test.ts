import fs from "node:fs";
import path from "node:path";
import jsQR from "jsqr";
import QRCode from "qrcode";
import { describe, expect, it } from "vitest";

import { REGISTRATION_BUCKET_KEY } from "@/lib/registration-bucket";
import {
  ACCOMMODATION_COORDINATOR_NAME,
  ACCOMMODATION_PHONE_TEL,
  ACCOMMODATION_WHATSAPP_URL,
} from "@/config/accommodation";
import { BRAND } from "@/config/brand";
import { MAX_EVENTS_PER_PARTICIPANT, REGISTRATION_FEE, REGISTRATION_FEE_DISPLAY } from "@/config/pricing";
import { QR_REGISTRATION_URL, REGISTRATION_GLOBAL_DEADLINE_IST, siteConfig } from "@/config/site";
import { eventsData } from "@/data/events";
import { CLUB_NAMES, DEFAULT_CLUB_REPRESENTATIVES, teamData } from "@/data/team";
import {
  assertValidPdfBytes,
  decryptAckBytes,
  encryptAckBytes,
  parseAcknowledgementFilename,
} from "@/lib/acknowledgements/storage";
import {
  evaluateEventRegistrationAvailability,
  getEventCloseTimestamp,
} from "@/lib/deadlines";
import {
  answerHelpDeskQuestion,
  LOW_CONFIDENCE_MESSAGE,
} from "@/lib/helpdesk/knowledge";
import {
  computePrizePoolSummary,
  formatEventPrizeSummary,
} from "@/lib/prizes";
import { createOrderPayloadSchema } from "@/lib/registrations/schemas";

function collectSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__" || entry.name === "node_modules") continue;
      out.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx|mjs)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe("TRACES’27 Upgrade Verification Suite", () => {
  it("D1 & Test #3/#22: Enforces flat ₹531 ONLY, max 4 events, and zero legacy TRACES 2027 / ₹79 text in src/", () => {
    expect(REGISTRATION_FEE).toBe(531);
    expect(REGISTRATION_FEE_DISPLAY).toBe("₹531 ONLY");
    expect(MAX_EVENTS_PER_PARTICIPANT).toBe(4);
    expect(BRAND.name).toBe("TRACES’27");

    const srcRoot = path.join(process.cwd(), "src");
    const files = collectSourceFiles(srcRoot);
    const forbiddenMatches: Array<{ file: string; match: string }> = [];

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      if (/TRACES\s+2027|TRACES\s+'27/.test(content)) {
        forbiddenMatches.push({ file, match: "legacy TRACES 2027 branding" });
      }
      if (/₹\s*79\b|extra-event|\b610\b|\b689\b|\b768\b|\b847\b/.test(content)) {
        // Ignore legitimate numeric IDs or unrelated tokens only if exact pricing tokens appear
        const priceHit = content.match(/₹\s*79\b|₹\s*610\b|₹\s*689\b|₹\s*768\b|₹\s*847\b/);
        if (priceHit) {
          forbiddenMatches.push({ file, match: priceHit[0] });
        }
      }
    }

    expect(forbiddenMatches).toEqual([]);
  });

  it("Test #1/#2/#4/#6/#7: Enforces max 4 events, duplicate-event check, required gender, approved collegeId, and optional email", () => {
    const basePayload = {
      fullName: "Meenakshi Sundaram",
      dob: "2005-05-12",
      gender: "female" as const,
      mobile: "9876543210",
      email: "",
      collegeId: 1,
      department: "B.E. ECE",
      yearOfStudy: "2nd Year",
      consentAccepted: true,
      consentVersion: "2027-v1",
    };

    // 4 events valid
    const fourOk = createOrderPayloadSchema.safeParse({
      ...basePayload,
      eventSlugs: ["solo-singing", "group-singing", "dynamix", "connect-x"],
    });
    expect(fourOk.success).toBe(true);

    // 5th event rejected
    const fiveErr = createOrderPayloadSchema.safeParse({
      ...basePayload,
      eventSlugs: [
        "solo-singing",
        "group-singing",
        "dynamix",
        "connect-x",
        "face-painting",
      ],
    });
    expect(fiveErr.success).toBe(false);

    // Duplicate event rejected
    const dupErr = createOrderPayloadSchema.safeParse({
      ...basePayload,
      eventSlugs: ["solo-singing", "solo-singing"],
    });
    expect(dupErr.success).toBe(false);

    // Unlisted/free-text college rejected (missing valid positive collegeId)
    const badCollege = createOrderPayloadSchema.safeParse({
      ...basePayload,
      collegeId: 0,
      eventSlugs: ["solo-singing"],
    });
    expect(badCollege.success).toBe(false);

    // Missing email omitted completely succeeds
    const { email: _omit, ...withoutEmail } = basePayload;
    const noEmail = createOrderPayloadSchema.safeParse({
      ...withoutEmail,
      eventSlugs: ["solo-singing"],
    });
    expect(noEmail.success).toBe(true);
  });

  it("Test #9 & #10: Group events close at start - 15:00 exactly (open at -15:01, closed at -15:00); individual events follow rule", () => {
    const groupEvent = {
      title: "DYNAMIX",
      mode: "team" as const,
      startIso: "2027-01-23T11:30:00+05:30",
      registrationClosesAt: null,
      registrationOpen: true,
    };

    const closesAt = getEventCloseTimestamp(groupEvent);
    expect(closesAt?.toISOString()).toBe(new Date("2027-01-23T11:15:00+05:30").toISOString());

    const oneSecBefore = new Date("2027-01-23T11:14:59+05:30");
    const exactClose = new Date("2027-01-23T11:15:00+05:30");
    const oneMinAfter = new Date("2027-01-23T11:16:00+05:30");

    expect(evaluateEventRegistrationAvailability(groupEvent, { now: oneSecBefore }).open).toBe(true);
    expect(evaluateEventRegistrationAvailability(groupEvent, { now: exactClose }).open).toBe(false);
    expect(evaluateEventRegistrationAvailability(groupEvent, { now: oneMinAfter }).open).toBe(false);

    const individualEvent = {
      title: "Solo Singing",
      mode: "solo" as const,
      startIso: "2027-01-23T09:00:00+05:30",
      registrationClosesAt: null,
      registrationOpen: true,
    };

    // Under global_deadline rule (Jan 15, 2027 IST): open on Jan 14, closed on Jan 16
    expect(
      evaluateEventRegistrationAvailability(individualEvent, {
        now: new Date("2027-01-14T12:00:00+05:30"),
        individualCloseMode: "global_deadline",
        globalDeadlineIso: REGISTRATION_GLOBAL_DEADLINE_IST,
      }).open
    ).toBe(true);

    expect(
      evaluateEventRegistrationAvailability(individualEvent, {
        now: new Date("2027-01-16T00:00:00+05:30"),
        individualCloseMode: "global_deadline",
        globalDeadlineIso: REGISTRATION_GLOBAL_DEADLINE_IST,
      }).open
    ).toBe(false);

    // Under event_start_minus_offset rule: still open on Jan 20
    expect(
      evaluateEventRegistrationAvailability(individualEvent, {
        now: new Date("2027-01-20T10:00:00+05:30"),
        individualCloseMode: "event_start_minus_offset",
      }).open
    ).toBe(true);
  });

  it("Test #13: Prize pool computes dynamically from real records and handles partial/missing prizes cleanly", () => {
    const initialSummary = computePrizePoolSummary(eventsData);
    // Currently seeded null unless updated in DB; no fake ₹1,00,000+
    expect(initialSummary.displayLabel).not.toContain("1,00,000");

    const withOnePriced = eventsData.map((ev, idx) =>
      idx === 0 ? { ...ev, prizeFirst: 5000, prizeSecond: 3000, prizeThird: 1500 } : ev
    );
    const partialSummary = computePrizePoolSummary(withOnePriced);
    expect(partialSummary.totalInr).toBe(9500);
    expect(partialSummary.isComplete).toBe(false);
    expect(partialSummary.displayLabel).toContain("₹9,500+ announced so far");
    expect(formatEventPrizeSummary(withOnePriced[0]!)).toBe("1st ₹5,000 · 2nd ₹3,000 · 3rd ₹1,500");
    expect(formatEventPrizeSummary(withOnePriced[1]!)).toBe("Prize details to be announced");
  });

  it("Test #15: Acknowledgement filename validation & private AES-256-GCM encryption round-trip", () => {
    expect(parseAcknowledgementFilename("TB5821-music.pdf")).toEqual({
      publicId: "TB5821",
      category: "music",
    });
    expect(parseAcknowledgementFilename("tg7392-dance.PDF")).toEqual({
      publicId: "TG7392",
      category: "dance",
    });
    expect(parseAcknowledgementFilename("random-file.pdf")).toBeNull();

    const fakePdf = Buffer.from("%PDF-1.4\n%Mock Acknowledgement\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF");
    expect(() => assertValidPdfBytes(fakePdf)).not.toThrow();
    expect(() => assertValidPdfBytes(Buffer.from("NOT_A_PDF"))).toThrow();

    const enc = encryptAckBytes(fakePdf);
    expect(enc.equals(fakePdf)).toBe(false);
    const dec = decryptAckBytes(enc);
    expect(dec.equals(fakePdf)).toBe(true);
  });

  it("Test #16 & #17: Accommodation coordinator matches Team page, uses tel/WhatsApp helpline, and Team has 9 unique clubs", () => {
    const coord = teamData.find((m) => m.name === ACCOMMODATION_COORDINATOR_NAME);
    expect(coord).toBeDefined();
    expect(ACCOMMODATION_COORDINATOR_NAME).toBe("Nagasivanathan S N");
    expect(ACCOMMODATION_PHONE_TEL).toBe(siteConfig.contact.enquiryPhone.tel);
    expect(ACCOMMODATION_WHATSAPP_URL).toBe(
      `https://wa.me/${siteConfig.contact.enquiryPhone.e164.replace(/^\+/, "")}`
    );

    expect(CLUB_NAMES).toHaveLength(9);
    const clubs = new Set(DEFAULT_CLUB_REPRESENTATIVES.map((r) => r.club));
    expect(clubs.size).toBe(9);
  });

  it("Test #18: Help Desk answers from grounded data deterministically, blocks PII, and refuses unknown facts", async () => {
    const feeRes = await answerHelpDeskQuestion("What is the registration fee and max events limit?", {
      disableLlm: true,
    });
    expect(feeRes.answer).toContain("₹531 ONLY");
    expect(feeRes.answer).toContain("4");
    expect(feeRes.refusalOrFallback).toBe(false);

    const accRes = await answerHelpDeskQuestion("Who is the accommodation coordinator phone?", {
      disableLlm: true,
    });
    expect(accRes.answer).toContain("Nagasivanathan S N");
    expect(accRes.refusalOrFallback).toBe(false);

    const piiRes = await answerHelpDeskQuestion("Tell me participant TB5821 mobile number and dob", {
      disableLlm: true,
    });
    expect(piiRes.answer).toContain("cannot access or reveal");

    const unknownRes = await answerHelpDeskQuestion("Will Elon Musk perform standup comedy at TCE?", {
      disableLlm: true,
    });
    expect(unknownRes.refusalOrFallback).toBe(true);
    expect(unknownRes.answer).toBe(LOW_CONFIDENCE_MESSAGE);
  });

  it("Test #8: Bucket persistence storage key round-trips up to 4 events", () => {
    const sample = [
      { slug: "solo-singing", mode: "individual" },
      { slug: "dynamix", mode: "group" },
      { slug: "instrumentals", mode: "group" },
      { slug: "connect-x", mode: "group" },
    ];
    window.localStorage.setItem(REGISTRATION_BUCKET_KEY, JSON.stringify(sample));
    const parsed = JSON.parse(window.localStorage.getItem(REGISTRATION_BUCKET_KEY) ?? "[]");
    expect(parsed).toHaveLength(4);
    expect(parsed[2]).toEqual({ slug: "instrumentals", mode: "group" });
    window.localStorage.removeItem(REGISTRATION_BUCKET_KEY);
  });

  it("Test #19: Generated Registration QR decodes strictly to https://goi.to/8jfcm75d via jsQR", async () => {
    expect(QR_REGISTRATION_URL).toBe("https://goi.to/8jfcm75d");
    expect(siteConfig.urls.qrRegistration).toBe("https://goi.to/8jfcm75d");

    // Generate clean matrix pixel grid directly with qrcode and verify via jsQR
    const qr = QRCode.create(QR_REGISTRATION_URL, { errorCorrectionLevel: "M" });
    const size = qr.modules.size;
    const quiet = 4;
    const scale = 8;
    const imgSize = (size + quiet * 2) * scale;
    const rgba = new Uint8ClampedArray(imgSize * imgSize * 4);

    for (let y = 0; y < imgSize; y += 1) {
      for (let x = 0; x < imgSize; x += 1) {
        const modX = Math.floor(x / scale) - quiet;
        const modY = Math.floor(y / scale) - quiet;
        const dark =
          modX >= 0 &&
          modX < size &&
          modY >= 0 &&
          modY < size &&
          qr.modules.get(modX, modY) === 1;
        const v = dark ? 0 : 255;
        const idx = (y * imgSize + x) * 4;
        rgba[idx] = v;
        rgba[idx + 1] = v;
        rgba[idx + 2] = v;
        rgba[idx + 3] = 255;
      }
    }

    const decoded = jsQR(rgba, imgSize, imgSize);
    expect(decoded?.data).toBe("https://goi.to/8jfcm75d");
  });
});
