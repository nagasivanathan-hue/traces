import { BRAND } from "@/config/brand";
import { MAX_EVENTS_PER_PARTICIPANT, REGISTRATION_FEE_DISPLAY } from "@/config/pricing";
import {
  formatDeadlineDisplayIst,
  REGISTRATION_GLOBAL_DEADLINE_IST,
  resolveRegistrationDeadlineIso,
  siteConfig,
} from "@/config/site";
import { eventsData } from "@/data/events";
import { teamData } from "@/data/team";
import {
  evaluateEventRegistrationAvailability,
  getIndividualCloseMode,
  GROUP_EVENT_CLOSE_OFFSET_MINUTES,
} from "@/lib/deadlines";
import { formatEventPrizeSummary } from "@/lib/prizes";
import {
  loadAccommodationConfig,
  loadParticipatingColleges,
  loadPublicEvents,
  loadPublicFaqs,
} from "@/lib/public-data";

export interface HelpDeskSourceChip {
  label: string;
  href: string;
}

export interface KnowledgeChunk {
  id: string;
  title: string;
  topic:
    | "fee"
    | "deadlines"
    | "id_format"
    | "registration"
    | "accommodation"
    | "colleges"
    | "acknowledgements"
    | "event"
    | "faq"
    | "contacts";
  text: string;
  keywords: string[];
  source: HelpDeskSourceChip;
}

export interface HelpDeskAnswerResult {
  answer: string;
  sources: HelpDeskSourceChip[];
  confidence: "high" | "medium" | "low";
  usedLlm: boolean;
  refusalOrFallback: boolean;
}

export const LOW_CONFIDENCE_MESSAGE =
  "I can’t verify that from official TRACES’27 information. Please contact the official organisers directly:";

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "is",
  "are",
  "was",
  "were",
  "what",
  "when",
  "where",
  "who",
  "whom",
  "which",
  "why",
  "how",
  "can",
  "could",
  "do",
  "does",
  "did",
  "to",
  "for",
  "of",
  "in",
  "on",
  "at",
  "by",
  "with",
  "about",
  "tell",
  "me",
  "please",
  "i",
  "my",
  "we",
  "our",
  "you",
  "your",
  "there",
  "any",
  "will",
  "be",
  "get",
  "need",
  "want",
  "know",
  "info",
  "details",
]);

export function normalizeQueryTokens(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9\u0B80-\u0BFF]+/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

export function looksLikePiiRequest(query: string): boolean {
  const q = query.toLowerCase();
  const hasSensitiveField =
    /\b(mobile|phone number|contact number|dob|date of birth|email|gender|sex|male|female|password|payment id|receipt)\b/.test(
      q
    );
  const asksAboutParticipant =
    /\b(participant|someone|friend|his|her|their|student|whose|lookup|find)\b/.test(q) ||
    /\b(tb|tg|tu)\d{4}\b/i.test(q) ||
    /tracestone_27_/i.test(q);
  // Allow questions about ID prefix rules ("does tb mean boy", "registration id format")
  const isRuleQuestion =
    /\b(format|prefix|mean|stand for|how does|what is registration id|recover)\b/.test(q) &&
    !/\d{4}/.test(q);
  return hasSensitiveField && asksAboutParticipant && !isRuleQuestion;
}

export async function buildGroundedKnowledgeChunks(now: Date = new Date()): Promise<KnowledgeChunk[]> {
  const [events, faqs, accommodation, colleges] = await Promise.all([
    loadPublicEvents().catch(() => eventsData),
    loadPublicFaqs().catch(() => []),
    loadAccommodationConfig(),
    loadParticipatingColleges().catch(() => []),
  ]);

  const deadlineDisplay = formatDeadlineDisplayIst(resolveRegistrationDeadlineIso());
  const individualMode = getIndividualCloseMode();
  const collegePreview = colleges
    .slice(0, 12)
    .map((c) => (c.city ? `${c.name} (${c.city})` : c.name))
    .join(", ");

  const chunks: KnowledgeChunk[] = [
    {
      id: "core-fee",
      title: "Registration Fee & Max Events",
      topic: "fee",
      text: `${BRAND.name} entry fee is a flat ${REGISTRATION_FEE_DISPLAY} per participant for up to ${MAX_EVENTS_PER_PARTICIPANT} competitions combined. Registering for a 5th event is not permitted. Only approved-college students may register on /register, and email is optional.`,
      keywords: ["fee", "price", "cost", "531", "only", "max", "maximum", "4", "limit", "events", "pass", "extra"],
      source: { label: "Register & Fee Info", href: "/register" },
    },
    {
      id: "core-deadlines",
      title: "Registration Deadlines",
      topic: "deadlines",
      text: `Global published registration deadline is ${deadlineDisplay} (${REGISTRATION_GLOBAL_DEADLINE_IST}, Asia/Kolkata). Group events stay open until ${GROUP_EVENT_CLOSE_OFFSET_MINUTES} minutes before their own scheduled start time (unless explicitly closed earlier). Individual events follow the ${
        individualMode === "event_start_minus_offset"
          ? `event-start minus ${GROUP_EVENT_CLOSE_OFFSET_MINUTES} minutes rule`
          : `global deadline (${deadlineDisplay})`
      }.`,
      keywords: ["deadline", "last date", "close", "closes", "closing", "when", "jan 15", "group", "individual", "15 minutes"],
      source: { label: "Events & Closing Times", href: "/events" },
    },
    {
      id: "core-id-format",
      title: "Registration ID Format & Recovery",
      topic: "id_format",
      text: `New ${BRAND.name} Registration IDs start with TB, TG, or TU depending on the registration profile option chosen during Step 1, followed by 4 digits (for example TB5821, TG7392, TU1648). Legacy IDs (such as TRACESTONE_27_... or TR27-...) remain valid. To view your registration, pass card, or downloads, use /lookup with your Registration ID and Date of Birth.`,
      keywords: ["id", "registration id", "participant id", "tb", "tg", "tu", "format", "lost", "forgot", "recover", "lookup", "card"],
      source: { label: "Registration Lookup", href: "/lookup" },
    },
    {
      id: "core-registration-steps",
      title: "Registration Steps & College Selection",
      topic: "registration",
      text: `To register for ${BRAND.name} (${siteConfig.dates.display} at ${siteConfig.college}), go to /register (or pick competitions via the Registration Bucket on /events): Step 1 Participant Details (name, DOB, mobile, profile option, approved college, optional email), Step 2 Select up to ${MAX_EVENTS_PER_PARTICIPANT} competitions (choosing Solo or Group mode for hybrid events and adding team members for group events), Step 3 Review & Confirm fee (${REGISTRATION_FEE_DISPLAY}), Step 4 Receive your permanent Registration ID.`,
      keywords: ["register", "registration", "steps", "how to", "bucket", "sign up", "form", "team", "solo", "group", "email"],
      source: { label: "Register Now", href: "/register" },
    },
    {
      id: "core-colleges",
      title: "Participating & Approved Colleges",
      topic: "colleges",
      text: `Participants must choose their college from the approved searchable list on /register (${colleges.length} approved entries currently listed, including ${collegePreview || siteConfig.college}). If your college is not listed, click "My college isn’t listed" on the registration form to contact the helpline (${siteConfig.contact.enquiryPhone.display} / ${siteConfig.contact.email}) for approval.`,
      keywords: ["college", "colleges", "approved", "listed", "not listed", "tce", "intercollegiate", "institution"],
      source: { label: "College Selection (/register)", href: "/register" },
    },
    {
      id: "core-accommodation",
      title: "Accommodation & Outstation Stay",
      topic: "accommodation",
      text: `Accommodation Coordinator: ${accommodation.coordinatorName}. Official helpline & WhatsApp: ${accommodation.phoneDisplay}. To request outstation accommodation, contact the coordinator via Call or WhatsApp and share your Full Name, College Name, confirmed Registration ID, and dates. Availability/rooms: ${accommodation.availabilityStatus ?? "To be announced"}. Fee: ${accommodation.feeNote ?? "To be announced"}. Check-in timings: ${accommodation.checkinTimings ?? "To be announced"}.`,
      keywords: ["accommodation", "hostel", "stay", "room", "rooms", "outstation", "boarding", "hospitality", "nagasivanathan"],
      source: { label: "Accommodation Guide", href: "/accommodation" },
    },
    {
      id: "core-acknowledgements",
      title: "Music & Dance Acknowledgements",
      topic: "acknowledgements",
      text: `The only participant-specific downloads on ${BRAND.name} are official event rulebook PDFs and your private Music (/acknowledgements/music) or Dance (/acknowledgements/dance) acknowledgement PDFs, unlocked securely using your Registration ID and Date of Birth.`,
      keywords: ["acknowledgement", "acknowledgements", "download", "music", "dance", "certificate", "pdf"],
      source: { label: "Music Acknowledgements", href: "/acknowledgements/music" },
    },
    {
      id: "core-contacts",
      title: "Official Organiser Contacts",
      topic: "contacts",
      text: `Official ${BRAND.name} contacts (${BRAND.org} / ${BRAND.association}, ${siteConfig.college}): Student Coordinators ${teamData
        .filter((m) => m.group === "Students in Charge")
        .map((m) => m.name)
        .join(" & ")}. Phone: ${siteConfig.contact.enquiryPhone.display}. Email: ${siteConfig.contact.email}. Instagram: ${siteConfig.contact.instagram.handle}. Dates: ${siteConfig.dates.display}. Campus venue: ${siteConfig.venueFull}.`,
      keywords: ["contact", "phone", "helpline", "email", "instagram", "address", "campus", "where", "madurai", "tce", "coordinator"],
      source: { label: "Contact & Helpline", href: "/contact" },
    },
  ];

  for (const ev of events) {
    const avail = evaluateEventRegistrationAvailability(ev, { now });
    const typeLabel =
      ev.mode === "both"
        ? `Hybrid Individual or Group (${ev.teamSize.min}–${ev.teamSize.max} members)`
        : ev.mode === "team"
          ? `Group (${ev.teamSize.min}–${ev.teamSize.max} members)`
          : "Individual (Solo)";
    const prizeLine = formatEventPrizeSummary(ev);
    const rulesSummary = ev.rules.slice(0, 5).join(" | ");
    const rbUrl = ev.rulebooks?.[0]?.url ?? "/events";

    chunks.push({
      id: `event-${ev.slug}`,
      title: ev.title,
      topic: "event",
      text: `${ev.title} (${ev.club ?? "Shristhi"} Club, category ${ev.categorySlug.replace(/-/g, " ")}): ${ev.description} Schedule: Day ${ev.day}${ev.timeDisplay ? ` · ${ev.timeDisplay}` : ""}, Venue: ${ev.venue ?? "TCE Campus"}. Format: ${typeLabel}. Status: ${avail.reason}. Prizes: ${prizeLine}. Rules: ${rulesSummary}. Rulebook: ${rbUrl}.`,
      keywords: [
        ev.slug.replace(/-/g, " "),
        ev.title.toLowerCase(),
        (ev.club ?? "").toLowerCase(),
        (ev.venue ?? "").toLowerCase(),
      ].filter(Boolean),
      source: { label: `${ev.title} Details`, href: `/events/${ev.slug}` },
    });
  }

  for (const faq of faqs) {
    chunks.push({
      id: `faq-${faq.id}`,
      title: faq.question,
      topic: "faq",
      text: `${faq.question} Answer: ${faq.answer}`,
      keywords: [faq.category],
      source: { label: "Official FAQ", href: "/faq" },
    });
  }

  return chunks;
}

function scoreChunk(chunk: KnowledgeChunk, queryTokens: string[], rawQueryLower: string): number {
  if (queryTokens.length === 0) return 0;

  const titleLower = chunk.title.toLowerCase();
  const textLower = chunk.text.toLowerCase();
  const keywordStr = chunk.keywords.join(" ").toLowerCase();

  let score = 0;
  // Strong phrase / title boost
  if (rawQueryLower.length >= 4 && titleLower.includes(rawQueryLower)) {
    score += 18;
  }

  // Document-frequency approximation weighted by field importance
  const docTokens = new Set(normalizeQueryTokens(`${chunk.title} ${chunk.text} ${keywordStr}`));
  let matchedCount = 0;

  for (const token of queryTokens) {
    let tokenScore = 0;
    if (titleLower.includes(token)) tokenScore += 6;
    if (keywordStr.includes(token)) tokenScore += 4.5;
    if (textLower.includes(token)) tokenScore += 2.2;
    else if (docTokens.has(token)) tokenScore += 1.5;

    if (tokenScore > 0) {
      matchedCount += 1;
      score += tokenScore;
    }
  }

  // Require meaningful token coverage so unrelated questions mentioning "TCE" or "fest" don't falsely match
  const coverage = matchedCount / queryTokens.length;
  if (queryTokens.length >= 3 && matchedCount < 2) {
    return 0;
  }
  if (queryTokens.length >= 4 && coverage < 0.34) {
    return 0;
  }

  score += coverage * 5;

  // Prefer core policy chunks on policy queries when tied with FAQ
  if (chunk.topic !== "faq" && chunk.topic !== "event") {
    score += 0.6;
  }

  return score;
}

export function retrieveTopChunks(
  query: string,
  chunks: KnowledgeChunk[],
  topK = 4
): Array<{ chunk: KnowledgeChunk; score: number }> {
  const rawLower = query.trim().toLowerCase();
  const tokens = normalizeQueryTokens(query);
  if (tokens.length === 0) return [];

  return chunks
    .map((chunk) => ({
      chunk,
      score: scoreChunk(chunk, tokens, rawLower),
    }))
    .filter((entry) => entry.score > 2.2)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

async function tryGeminiGroundedPhrase(
  query: string,
  retrieved: Array<{ chunk: KnowledgeChunk; score: number }>
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || retrieved.length === 0) return null;

  const contextBlock = retrieved
    .map((r, i) => `[${i + 1}] ${r.chunk.title}: ${r.chunk.text}`)
    .join("\n");

  const systemInstruction = [
    `You are the official ${BRAND.name} Help Desk assistant for ${BRAND.association} at ${BRAND.college}.`,
    "ONLY state facts present verbatim in the VERIFIED CONTEXT below.",
    "NEVER invent fees, dates, prize amounts, phone numbers, schedules, venues, rules, or people.",
    `If the verified context does not directly answer the question, reply exactly: "${LOW_CONFIDENCE_MESSAGE}"`,
    "Keep replies concise (2–4 sentences or compact bullet points).",
  ].join(" ");

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5500);
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `VERIFIED CONTEXT:\n${contextBlock}\n\nUSER QUESTION:\n${query}`,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 280,
          },
        }),
      }
    );
    clearTimeout(timeout);
    if (!res.ok) return null;
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text && text.length > 0 ? text : null;
  } catch {
    return null;
  }
}

export async function answerHelpDeskQuestion(
  rawQuery: string,
  options?: { now?: Date; disableLlm?: boolean }
): Promise<HelpDeskAnswerResult> {
  const query = rawQuery.trim();
  if (!query) {
    return {
      answer: LOW_CONFIDENCE_MESSAGE,
      sources: [{ label: "Contact Help Desk", href: "/contact" }],
      confidence: "low",
      usedLlm: false,
      refusalOrFallback: true,
    };
  }

  if (looksLikePiiRequest(query)) {
    return {
      answer:
        "I cannot access or reveal participant personal details such as mobile numbers, email addresses, dates of birth, payment records, or gender selections. To check your own registration, use the private Lookup page with your Registration ID and Date of Birth.",
      sources: [{ label: "Participant Lookup", href: "/lookup" }],
      confidence: "high",
      usedLlm: false,
      refusalOrFallback: false,
    };
  }

  const chunks = await buildGroundedKnowledgeChunks(options?.now);
  const retrieved = retrieveTopChunks(query, chunks, 4);
  const best = retrieved[0];

  // Low-confidence gate: require meaningful match
  if (!best || best.score < 5.5) {
    return {
      answer: LOW_CONFIDENCE_MESSAGE,
      sources: [{ label: "Official Contact & Helpline", href: "/contact" }],
      confidence: "low",
      usedLlm: false,
      refusalOrFallback: true,
    };
  }

  const uniqueSources: HelpDeskSourceChip[] = [];
  const seenHref = new Set<string>();
  for (const r of retrieved.slice(0, 3)) {
    if (!seenHref.has(r.chunk.source.href)) {
      seenHref.add(r.chunk.source.href);
      uniqueSources.push(r.chunk.source);
    }
  }

  if (!options?.disableLlm) {
    const llmText = await tryGeminiGroundedPhrase(query, retrieved);
    if (llmText) {
      const triggeredFallback = llmText.includes("I can’t verify") || llmText.includes("I can't verify");
      return {
        answer: llmText,
        sources: uniqueSources,
        confidence: triggeredFallback ? "low" : "high",
        usedLlm: true,
        refusalOrFallback: triggeredFallback,
      };
    }
  }

  // Deterministic grounded response from top retrieved chunks
  const primary = retrieved[0]!.chunk;
  const secondary =
    retrieved[1] && retrieved[1].score >= best.score * 0.72 && retrieved[1].chunk.id !== primary.id
      ? retrieved[1].chunk
      : null;

  const deterministicText = secondary
    ? `${primary.text}\n\nRelated (${secondary.title}): ${secondary.text}`
    : primary.text;

  return {
    answer: deterministicText,
    sources: uniqueSources,
    confidence: best.score >= 8.5 ? "high" : "medium",
    usedLlm: false,
    refusalOrFallback: false,
  };
}
