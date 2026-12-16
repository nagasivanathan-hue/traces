"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { Badge, Card, Chip, Input, useToast } from "@/components/ui";
import {
  buildFeeShortLine,
  calculateRegistrationFeePaise,
  formatInrFromPaise,
  MAX_EVENTS_PER_PARTICIPANT,
  REGISTRATION_FEE_DISPLAY,
} from "@/config/pricing";
import { siteConfig } from "@/config/site";
import { LION_PALETTE } from "@/lib/contrast";
import {
  evaluateEventRegistrationAvailability,
  formatRemainingUntilClose,
  resolveParticipationMode,
  type ParticipationModeChoice,
} from "@/lib/deadlines";
import type { RegistrationGender } from "@/lib/participant-id";
import type { PublicEventItem } from "@/lib/public-data";
import { useRegistrationBucket } from "@/lib/registration-bucket";
import { CONSENT_VERSION, normalizeIndianMobile } from "@/lib/registrations/schemas";
import { analyzeScheduleConflicts } from "@/lib/shortlist";

export interface ApprovedCollegeOption {
  id: number | null;
  name: string;
  city: string | null;
}

interface TeamMemberDraft {
  fullName: string;
  mobile: string;
  collegeName: string;
}

interface ConfirmationRecord {
  publicId: string;
  participantName: string;
  collegeName: string;
  eventTitles: string[];
  formattedAmount: string;
  gatewayPaymentId: string;
  gatewayOrderId: string;
}

interface PersistedDraft {
  step: 1 | 2 | 3;
  fullName: string;
  dob: string;
  mobile: string;
  gender: RegistrationGender | "";
  email: string;
  collegeId: number | null;
  department: string;
  yearOfStudy: string;
  teamName: string;
  teamMembers: TeamMemberDraft[];
}

const DRAFT_STORAGE_KEY = "traces27_reg_draft_v3";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

async function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (window.Razorpay) return true;
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function RegisterWizardClient({
  events,
  colleges,
  maxEvents = MAX_EVENTS_PER_PARTICIPANT,
  gstInclusive = false,
  initialEventSlug,
  turnstileSiteKey = null,
}: {
  events: PublicEventItem[];
  colleges: ApprovedCollegeOption[];
  maxEvents?: number;
  gstInclusive?: boolean;
  initialEventSlug?: string;
  turnstileSiteKey?: string | null;
}) {
  const effectiveMaxEvents = Math.min(maxEvents, MAX_EVENTS_PER_PARTICIPANT);
  const { pushToast } = useToast();
  const {
    entries: bucketEntries,
    slugs: selectedSlugs,
    addItem,
    removeItem,
    setItemMode,
    clearBucket,
  } = useRegistrationBucket();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [submitting, setSubmitting] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const [fullName, setFullName] = useState("");
  const [dob, setDob] = useState("");
  const [mobile, setMobile] = useState("");
  const [gender, setGender] = useState<RegistrationGender | "">("");
  const [email, setEmail] = useState("");

  // Searchable Approved College Combobox
  const [collegeSearch, setCollegeSearch] = useState("");
  const [collegeDropdownOpen, setCollegeDropdownOpen] = useState(false);
  const [selectedCollegeId, setSelectedCollegeId] = useState<number | null>(
    colleges.find((c) => typeof c.id === "number")?.id ?? null
  );

  const [department, setDepartment] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState("");

  const [teamName, setTeamName] = useState("");
  const [teamMembers, setTeamMembers] = useState<TeamMemberDraft[]>([]);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
  const [closedEventAlert, setClosedEventAlert] = useState<{
    slug: string;
    message: string;
  } | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmationRecord | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // Live countdown ticker
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  // Seed initialEventSlug into bucket if present and not full
  useEffect(() => {
    if (!initialEventSlug) return;
    const match = events.find((e) => e.slug === initialEventSlug);
    if (!match) return;
    const defaultMode: ParticipationModeChoice = match.mode === "team" ? "group" : "individual";
    addItem(match.slug, defaultMode);
  }, [initialEventSlug, events, addItem]);

  // Restore draft from sessionStorage cleanly after hydration
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
        if (!raw) return;
        const draft = JSON.parse(raw) as Partial<PersistedDraft>;
        if (draft.fullName) setFullName(draft.fullName);
        if (draft.dob) setDob(draft.dob);
        if (draft.mobile) setMobile(draft.mobile);
        if (
          draft.gender === "male" ||
          draft.gender === "female" ||
          draft.gender === "prefer_not_to_say"
        ) {
          setGender(draft.gender);
        }
        if (draft.email) setEmail(draft.email);
        if (typeof draft.collegeId === "number") {
          setSelectedCollegeId(draft.collegeId);
        }
        if (draft.department) setDepartment(draft.department);
        if (draft.yearOfStudy) setYearOfStudy(draft.yearOfStudy);
        if (draft.teamName) setTeamName(draft.teamName);
        if (Array.isArray(draft.teamMembers)) setTeamMembers(draft.teamMembers);
        if (draft.step === 2 || draft.step === 3) setStep(draft.step);
      } catch {
        // ignore corrupted sessionStorage
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Autosave draft to sessionStorage
  useEffect(() => {
    if (confirmation) return;
    try {
      const payload: PersistedDraft = {
        step: step === 4 ? 3 : step,
        fullName,
        dob,
        mobile,
        gender,
        email,
        collegeId: selectedCollegeId,
        department,
        yearOfStudy,
        teamName,
        teamMembers,
      };
      sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota/private mode failures
    }
  }, [
    step,
    fullName,
    dob,
    mobile,
    gender,
    email,
    selectedCollegeId,
    department,
    yearOfStudy,
    teamName,
    teamMembers,
    confirmation,
  ]);

  const approvedColleges = useMemo(
    () => colleges.filter((c): c is { id: number; name: string; city: string | null } => typeof c.id === "number"),
    [colleges]
  );

  const filteredColleges = useMemo(() => {
    const q = collegeSearch.trim().toLowerCase();
    if (!q) return approvedColleges;
    return approvedColleges.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.city?.toLowerCase().includes(q) ?? false)
    );
  }, [approvedColleges, collegeSearch]);

  const selectedCollegeRecord = useMemo(
    () => approvedColleges.find((c) => c.id === selectedCollegeId) ?? null,
    [approvedColleges, selectedCollegeId]
  );

  const eventModes = useMemo(() => {
    const map: Record<string, ParticipationModeChoice> = {};
    for (const entry of bucketEntries) {
      map[entry.slug] = entry.mode;
    }
    return map;
  }, [bucketEntries]);

  const selectedEvents = useMemo(
    () => events.filter((ev) => selectedSlugs.includes(ev.slug)),
    [events, selectedSlugs]
  );

  const selectedAvailability = useMemo(
    () =>
      selectedEvents.map((ev) => {
        const chosenMode = resolveParticipationMode(ev, eventModes[ev.slug]);
        return {
          event: ev,
          chosenMode,
          status: evaluateEventRegistrationAvailability(ev, { chosenMode, now }),
        };
      }),
    [selectedEvents, eventModes, now]
  );

  const closedSelectedEvents = useMemo(
    () => selectedAvailability.filter((item) => !item.status.open),
    [selectedAvailability]
  );

  const conflictReport = useMemo(
    () => analyzeScheduleConflicts(selectedEvents, 15),
    [selectedEvents]
  );

  const feeBreakdown = useMemo(() => {
    if (selectedSlugs.length === 0) return null;
    return calculateRegistrationFeePaise({
      eventCount: selectedSlugs.length,
      maxEvents: effectiveMaxEvents,
    });
  }, [selectedSlugs.length, effectiveMaxEvents]);

  const groupSelectedEvents = useMemo(
    () =>
      selectedEvents.filter(
        (ev) => resolveParticipationMode(ev, eventModes[ev.slug]) === "group"
      ),
    [selectedEvents, eventModes]
  );
  const requiresTeamDetails = groupSelectedEvents.length > 0;
  const totalMembers = 1 + teamMembers.length;
  const teamSizeIssue = useMemo(() => {
    for (const ev of groupSelectedEvents) {
      if (totalMembers < ev.teamSize.min || totalMembers > ev.teamSize.max) {
        return `${ev.title} requires ${ev.teamSize.min}–${ev.teamSize.max} total members (including you).`;
      }
    }
    return null;
  }, [groupSelectedEvents, totalMembers]);

  const mobileValid = Boolean(normalizeIndianMobile(mobile));
  const emailValid = !email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const dobValid = /^\d{4}-\d{2}-\d{2}$/.test(dob.trim());
  const collegeValid = Boolean(selectedCollegeRecord);
  const genderValid =
    gender === "male" || gender === "female" || gender === "prefer_not_to_say";

  const step1Valid =
    fullName.trim().length >= 2 &&
    dobValid &&
    mobileValid &&
    genderValid &&
    emailValid &&
    collegeValid &&
    department.trim().length >= 2 &&
    yearOfStudy.trim().length >= 1;

  const step2Valid =
    selectedSlugs.length >= 1 &&
    selectedSlugs.length <= effectiveMaxEvents &&
    closedSelectedEvents.length === 0 &&
    !teamSizeIssue;

  const remainingEvents = Math.max(0, effectiveMaxEvents - selectedSlugs.length);

  const toggleEvent = (ev: PublicEventItem) => {
    if (selectedSlugs.includes(ev.slug)) {
      removeItem(ev.slug);
      setClosedEventAlert((prev) => (prev?.slug === ev.slug ? null : prev));
      return;
    }
    if (selectedSlugs.length >= effectiveMaxEvents) {
      pushToast(`Maximum ${effectiveMaxEvents} events allowed per participant.`, "warning");
      return;
    }
    const chosenMode: ParticipationModeChoice = ev.mode === "team" ? "group" : "individual";
    const availability = evaluateEventRegistrationAvailability(ev, { chosenMode, now });
    if (!availability.open) {
      pushToast(availability.reason ?? `Registration closed for ${ev.title}.`, "error");
      return;
    }
    const res = addItem(ev.slug, chosenMode);
    if (!res.ok) {
      pushToast(res.reason ?? `Maximum ${effectiveMaxEvents} events allowed.`, "warning");
      return;
    }
    // Warn (never block) on time-slot conflict
    const hypothetical = analyzeScheduleConflicts([...selectedEvents, ev], 15);
    if (hypothetical.overlaps.length > 0) {
      pushToast(
        `Heads up: ${ev.title} overlaps in time with another selected competition.`,
        "warning"
      );
    }
  };

  const handlePayNow = async () => {
    if (!consentAccepted) {
      pushToast("Accept the Terms, Privacy Notice, and Refund Policy first.", "error");
      return;
    }
    if (!selectedCollegeRecord || !genderValid) {
      pushToast("Complete all required Step 1 details first.", "error");
      setStep(1);
      return;
    }

    setSubmitting(true);
    setClosedEventAlert(null);
    try {
      const orderRes = await fetch("/api/registrations/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          dob: dob.trim(),
          mobile: mobile.trim(),
          gender,
          email: email.trim(),
          collegeId: selectedCollegeRecord.id,
          department: department.trim(),
          yearOfStudy: yearOfStudy.trim(),
          eventSlugs: selectedSlugs,
          eventModes,
          teamName: teamName.trim() || undefined,
          teamMembers,
          consentAccepted: true,
          consentVersion: CONSENT_VERSION,
          idempotencyKey,
          turnstileToken: turnstileToken || undefined,
        }),
      });

      const orderJson = (await orderRes.json().catch(() => ({}))) as {
        orderId?: string;
        gatewayOrderId?: string;
        gatewayKeyId?: string | null;
        mode?: string;
        amountPaise?: number;
        currency?: string;
        formattedTotal?: string;
        error?: string;
        code?: string;
        closedEventSlug?: string;
      };

      if (!orderRes.ok || !orderJson.gatewayOrderId || !orderJson.gatewayKeyId) {
        if (orderJson.code === "EVENT_REGISTRATION_CLOSED" && orderJson.closedEventSlug) {
          setClosedEventAlert({
            slug: orderJson.closedEventSlug,
            message: orderJson.error ?? "One of your selected events has closed.",
          });
        }
        pushToast(orderJson.error || "Unable to create payment order.", "error");
        setSubmitting(false);
        return;
      }

      const loaded = await loadRazorpayCheckoutScript();
      if (!loaded || !window.Razorpay) {
        pushToast("Unable to load Razorpay Checkout script. Check network/adblocker.", "error");
        setSubmitting(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: orderJson.gatewayKeyId,
        amount: orderJson.amountPaise,
        currency: orderJson.currency ?? "INR",
        name: siteConfig.name,
        description: `${selectedSlugs.length} Competition Registration (${orderJson.mode === "test" ? "TEST" : "LIVE"})`,
        order_id: orderJson.gatewayOrderId,
        prefill: {
          name: fullName.trim(),
          contact: normalizeIndianMobile(mobile) ?? mobile.trim(),
          email: email.trim() || undefined,
        },
        theme: { color: LION_PALETTE.maroonBright },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
            pushToast("Payment window closed before completion.", "warning");
          },
        },
        handler: async (resp: {
          razorpay_order_id?: string;
          razorpay_payment_id?: string;
          razorpay_signature?: string;
        }) => {
          try {
            const verifyRes = await fetch("/api/registrations/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: orderJson.orderId,
                razorpay_order_id: resp.razorpay_order_id,
                razorpay_payment_id: resp.razorpay_payment_id,
                razorpay_signature: resp.razorpay_signature,
              }),
            });
            const verifyJson = (await verifyRes.json().catch(() => ({}))) as Partial<ConfirmationRecord> & {
              verified?: boolean;
              error?: string;
            };
            if (!verifyRes.ok || !verifyJson.verified || !verifyJson.publicId) {
              pushToast(
                verifyJson.error || "Payment signature verification failed.",
                "error"
              );
              setSubmitting(false);
              return;
            }
            sessionStorage.removeItem(DRAFT_STORAGE_KEY);
            clearBucket();
            setConfirmation({
              publicId: verifyJson.publicId,
              participantName: verifyJson.participantName ?? fullName,
              collegeName: verifyJson.collegeName ?? selectedCollegeRecord.name,
              eventTitles: verifyJson.eventTitles ?? [],
              formattedAmount:
                verifyJson.formattedAmount ??
                (feeBreakdown ? formatInrFromPaise(feeBreakdown.totalPaise) : "₹531"),
              gatewayPaymentId: verifyJson.gatewayPaymentId ?? resp.razorpay_payment_id ?? "",
              gatewayOrderId: verifyJson.gatewayOrderId ?? resp.razorpay_order_id ?? "",
            });
            setStep(4);
            setIdempotencyKey(
              typeof crypto !== "undefined" && "randomUUID" in crypto
                ? crypto.randomUUID()
                : `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`
            );
            pushToast(`Payment verified! Your ${siteConfig.name} ID is confirmed.`, "success");
          } catch {
            pushToast("Server verification failed after checkout.", "error");
          } finally {
            setSubmitting(false);
          }
        },
      });

      rzp.open();
    } catch {
      pushToast("Unable to connect to payment initialization endpoint.", "error");
      setSubmitting(false);
    }
  };

  const handleCopyId = async () => {
    if (!confirmation) return;
    try {
      await navigator.clipboard.writeText(confirmation.publicId);
      setCopiedId(true);
      pushToast("Registration ID copied to clipboard.", "success");
      setTimeout(() => setCopiedId(false), 2500);
    } catch {
      pushToast("Unable to access clipboard — copy manually.", "warning");
    }
  };

  const eventsByCategory = useMemo(
    () =>
      siteConfig.categories.map((cat) => ({
        category: cat,
        items: events.filter((e) => e.categorySlug === cat.slug),
      })),
    [events]
  );

  return (
    <div className="space-y-6">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Registration steps">
        {[
          { num: 1, label: "1. Details" },
          { num: 2, label: "2. Events" },
          { num: 3, label: "3. Review & Pay" },
          { num: 4, label: "4. Confirmed ID" },
        ].map((item) => (
          <li
            key={item.num}
            className={`rounded-[var(--radius-md)] border px-3 py-2 text-center text-xs font-extrabold ${
              step === item.num
                ? "border-[var(--blue)] bg-[var(--blue)] text-[var(--cream)]"
                : step > item.num
                  ? "border-[var(--teal)] bg-[var(--teal-tint)] text-[var(--aqua)]"
                  : "border-[var(--border-strong)]/15 bg-[var(--bg-alt)] text-[var(--text-muted)]"
            }`}
          >
            {item.label}
          </li>
        ))}
      </ol>

      {step === 1 ? (
        <Card className="space-y-5 p-6 sm:p-8">
          <div>
            <Badge tone="blue">Step 1 · Autosaved · {REGISTRATION_FEE_DISPLAY}</Badge>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
              Participant Details
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Your Registration ID + Date of Birth will be your credentials on Participant Lookup.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full Name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="As on college ID"
            />
            <Input
              label="Date of Birth"
              type="date"
              required
              value={dob}
              onChange={(e) => setDob(e.target.value)}
            />
            <Input
              label="Mobile Number (+91)"
              type="tel"
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="+91 98765 43210"
              error={mobile && !mobileValid ? "Enter a valid 10-digit +91 mobile number" : undefined}
            />
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-[var(--text)]">
                Gender <span className="text-[var(--red)]">*</span>
              </span>
              <select
                required
                aria-label="Gender"
                value={gender}
                onChange={(e) => setGender(e.target.value as RegistrationGender | "")}
                className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--border-strong)]/25 bg-[var(--surface-card)] px-3 text-sm font-semibold text-[var(--text)]"
              >
                <option value="">Select option</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="prefer_not_to_say">Prefer not to say</option>
              </select>
              <span className="text-[11px] text-[var(--text-muted)]">
                Used solely to assign your TB / TG / TU ID prefix; kept private.
              </span>
            </label>
            <div className="sm:col-span-2">
              <Input
                label="Email Address (Optional)"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Optional — only if you want a receipt emailed"
                error={email && !emailValid ? "Enter a valid email address" : undefined}
              />
            </div>
          </div>

          {/* Searchable Approved College Combobox */}
          <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg-alt)] p-4">
            <div className="relative">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-[var(--text)]">
                  Approved College <span className="text-[var(--red)]">*</span>
                </span>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    role="combobox"
                    aria-expanded={collegeDropdownOpen}
                    aria-controls="approved-college-listbox"
                    aria-autocomplete="list"
                    placeholder="Search approved colleges..."
                    value={
                      collegeDropdownOpen
                        ? collegeSearch
                        : (selectedCollegeRecord
                            ? `${selectedCollegeRecord.name}${selectedCollegeRecord.city ? ` (${selectedCollegeRecord.city})` : ""}`
                            : collegeSearch)
                    }
                    onFocus={() => {
                      setCollegeDropdownOpen(true);
                      setCollegeSearch("");
                    }}
                    onChange={(e) => {
                      setCollegeSearch(e.target.value);
                      setCollegeDropdownOpen(true);
                    }}
                    className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--border-strong)]/30 bg-[var(--surface-card)] pr-4 pl-10 text-sm font-semibold text-[var(--text)] placeholder:text-[var(--text-muted)]"
                  />
                </div>
              </label>

              {collegeDropdownOpen ? (
                <div
                  id="approved-college-listbox"
                  role="listbox"
                  aria-label="Approved colleges"
                  className="mt-1.5 max-h-56 overflow-y-auto rounded-[var(--radius-md)] border border-[var(--gold)]/45 bg-[var(--surface)] shadow-[var(--shadow-2)]"
                >
                  {filteredColleges.length === 0 ? (
                    <div className="p-3 text-xs text-[var(--soft)]">
                      No approved colleges match &ldquo;{collegeSearch}&rdquo;.
                    </div>
                  ) : (
                    filteredColleges.map((col) => {
                      const active = col.id === selectedCollegeId;
                      return (
                        <button
                          key={col.id}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => {
                            setSelectedCollegeId(col.id);
                            setCollegeSearch("");
                            setCollegeDropdownOpen(false);
                          }}
                          className={`flex min-h-11 w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-sm transition-colors ${
                            active
                              ? "bg-[var(--gold)] font-extrabold text-[var(--night)]"
                              : "text-[var(--ivory)] hover:bg-[var(--raised)]"
                          }`}
                        >
                          <span>
                            {col.name}
                            {col.city ? ` · ${col.city}` : ""}
                          </span>
                          {active ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
                        </button>
                      );
                    })
                  )}
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-soft)] bg-[var(--night-deep)]/60 px-3.5 py-2.5 text-xs">
              <span className="text-[var(--soft)]">
                My college isn&apos;t listed? Contact the {siteConfig.name} desk to add your institution:
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={siteConfig.contact.enquiryPhone.tel}
                  className="inline-flex min-h-9 items-center gap-1 rounded-[var(--radius-pill)] border border-[var(--gold)]/45 px-2.5 py-1 font-bold text-[var(--gold)] hover:bg-[var(--raised)]"
                >
                  <Phone className="h-3 w-3" aria-hidden="true" />
                  <span>{siteConfig.contact.enquiryPhone.display}</span>
                </a>
                <a
                  href={`mailto:${siteConfig.contact.email}?subject=${encodeURIComponent("Add College to TRACES’27 List")}`}
                  className="inline-flex min-h-9 items-center gap-1 rounded-[var(--radius-pill)] border border-[var(--border-soft)] px-2.5 py-1 font-bold text-[var(--ivory)] hover:border-[var(--gold)]"
                >
                  <Mail className="h-3 w-3" aria-hidden="true" />
                  <span>Email Desk</span>
                </a>
                <a
                  href={`https://wa.me/${siteConfig.contact.enquiryPhone.e164.replace(/^\+/, "")}?text=${encodeURIComponent("Hi TRACES’27 team, please add our college to the approved list.")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center gap-1 rounded-[var(--radius-pill)] border border-[var(--teal)]/45 px-2.5 py-1 font-bold text-[var(--aqua)] hover:bg-[var(--raised)]"
                >
                  <MessageCircle className="h-3 w-3" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Department"
              required
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g., B.E. CSE / B.A. English"
            />
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-[var(--text)]">
                Year of Study <span className="text-[var(--red)]">*</span>
              </span>
              <select
                value={yearOfStudy}
                onChange={(e) => setYearOfStudy(e.target.value)}
                className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--surface-card)] px-3 text-sm font-semibold text-[var(--text)]"
              >
                <option value="">Select year</option>
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
                <option value="5th Year">5th Year</option>
                <option value="PG / Research">PG / Research</option>
              </select>
            </label>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={!step1Valid}
              onClick={() => setStep(2)}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-6 py-2.5 text-sm font-bold text-[var(--cream)] disabled:opacity-45"
            >
              <span>Continue to Event Selection</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </Card>
      ) : null}

      {step === 2 ? (
        <Card className="space-y-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-strong)]/10 pb-4">
            <div>
              <Badge tone="purple">Step 2 · Max {effectiveMaxEvents} Events</Badge>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
                Select Competitions
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{buildFeeShortLine(gstInclusive)}</p>
            </div>
            <div className="rounded-[var(--radius-md)] border border-[var(--gold)]/35 bg-[var(--night-deep)] px-4 py-2.5 text-right">
              <p
                data-testid="bucket-counter-text"
                className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--gold)]"
              >
                {selectedSlugs.length} of {effectiveMaxEvents} events selected · {remainingEvents} remaining
              </p>
              <p
                data-testid="wizard-live-total"
                className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--ivory)]"
              >
                {REGISTRATION_FEE_DISPLAY}
              </p>
            </div>
          </div>

          {closedSelectedEvents.length > 0 ? (
            <div
              role="alert"
              className="space-y-2 rounded-[var(--radius-md)] border border-[var(--rose)] bg-[var(--crimson-tint)] p-4 text-sm text-[var(--ivory)]"
            >
              <p className="font-bold text-[var(--rose)]">
                One or more events in your bucket have closed:
              </p>
              <ul className="space-y-2">
                {closedSelectedEvents.map((item) => (
                  <li key={item.event.slug} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs">
                      {item.status.reason ?? `${item.event.title} is closed.`}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(item.event.slug)}
                      className="inline-flex min-h-9 items-center gap-1 rounded-[var(--radius-pill)] bg-[var(--maroon)] px-3 py-1 text-xs font-bold text-[var(--cream)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove {item.event.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {conflictReport.conflicts.length > 0 ? (
            <div
              role="status"
              className="rounded-[var(--radius-md)] border border-[var(--amber)]/65 bg-[var(--orange-tint)] p-4 text-sm text-[var(--text)]"
            >
              <p className="flex items-center gap-2 font-bold text-[var(--gold)]">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                <span>Time-Slot Clash Warning (You may still continue)</span>
              </p>
              <p className="mt-1 text-xs text-[var(--soft)]">
                {conflictReport.conflicts.map((c) => c.message).join(" ")}
              </p>
            </div>
          ) : null}

          {/* Selected Bucket Summary */}
          {selectedAvailability.length > 0 ? (
            <div className="space-y-2.5 rounded-[var(--radius-md)] border border-[var(--border-soft)] bg-[var(--night-deep)]/65 p-4">
              <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--gold)] uppercase">
                Selected in Your Bucket
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {selectedAvailability.map(({ event: ev, chosenMode, status }) => (
                  <div
                    key={ev.slug}
                    className="flex flex-col justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-soft)] bg-[var(--surface)] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-[var(--ivory)]">{ev.title}</p>
                        <p className="text-[11px] text-[var(--soft)]">
                          {ev.club ? `${ev.club} · ` : ""}Day {ev.day}
                          {ev.timeDisplay ? ` · ${ev.timeDisplay}` : ""}
                          {ev.venue ? ` · ${ev.venue}` : ""}
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-[var(--gold)]">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          <span>
                            {status.open
                              ? `Closes in ${formatRemainingUntilClose(status.closesAt, now)}`
                              : "Closed"}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(ev.slug)}
                        aria-label={`Remove ${ev.title}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--rose)]/40 text-[var(--rose)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {ev.mode === "both" ? (
                      <div className="flex items-center gap-2 border-t border-[var(--border-soft)] pt-2 text-[11px]">
                        <span className="font-bold text-[var(--soft)]">Mode:</span>
                        <button
                          type="button"
                          onClick={() => setItemMode(ev.slug, "individual")}
                          className={`rounded-full px-2.5 py-0.5 font-bold ${
                            chosenMode === "individual"
                              ? "bg-[var(--gold)] text-[var(--night)]"
                              : "border border-[var(--border-soft)] text-[var(--soft)]"
                          }`}
                        >
                          Individual
                        </button>
                        <button
                          type="button"
                          onClick={() => setItemMode(ev.slug, "group")}
                          className={`rounded-full px-2.5 py-0.5 font-bold ${
                            chosenMode === "group"
                              ? "bg-[var(--gold)] text-[var(--night)]"
                              : "border border-[var(--border-soft)] text-[var(--soft)]"
                          }`}
                        >
                          Group
                        </button>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="space-y-6">
            {eventsByCategory.map(({ category, items }) => (
              <div key={category.slug} className="space-y-2.5">
                <h3 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--text)]">
                  {category.name}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {items.map((ev) => {
                    const selected = selectedSlugs.includes(ev.slug);
                    const chosenMode = resolveParticipationMode(ev, eventModes[ev.slug]);
                    const availability = evaluateEventRegistrationAvailability(ev, {
                      chosenMode,
                      now,
                    });
                    const atLimit = selectedSlugs.length >= effectiveMaxEvents && !selected;
                    const disabled = (!availability.open && !selected) || atLimit;

                    return (
                      <Chip
                        key={ev.slug}
                        selected={selected}
                        disabled={disabled}
                        onClick={() => toggleEvent(ev)}
                      >
                        <span className="inline-flex items-center gap-1">
                          {ev.mode === "solo" ? (
                            <User className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <Users className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span>{ev.title}</span>
                        </span>
                        <span className="ml-1.5 text-[10px] opacity-80">
                          (D{ev.day} ·{" "}
                          {ev.mode === "solo"
                            ? "Individual"
                            : ev.mode === "team"
                              ? `Group ${ev.teamSize.min}–${ev.teamSize.max}`
                              : `Ind/Grp ${ev.teamSize.min}–${ev.teamSize.max}`}
                          {availability.open && availability.closesAt
                            ? ` · ${formatRemainingUntilClose(availability.closesAt, now)}`
                            : " · Closed"}
                          )
                        </span>
                      </Chip>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {requiresTeamDetails ? (
            <div className="space-y-4 rounded-[var(--radius-md)] border border-[var(--border-strong)]/12 bg-[var(--bg-alt)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--text)]">
                    Team Details
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    {teamSizeIssue
                      ? teamSizeIssue
                      : "Team member count meets the selected group event rules."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setTeamMembers((prev) => [
                      ...prev,
                      {
                        fullName: "",
                        mobile: "",
                        collegeName: selectedCollegeRecord?.name ?? "",
                      },
                    ])
                  }
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-3.5 py-1.5 text-xs font-bold text-[var(--cream)]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Member</span>
                </button>
              </div>

              <Input
                label="Team Name (if applicable)"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="e.g., Shristhi Ensemble"
              />

              {teamMembers.map((member, idx) => (
                <div
                  key={idx}
                  className="grid gap-3 rounded-[var(--radius-md)] border border-[var(--border-strong)]/10 bg-[var(--surface-card)] p-3 sm:grid-cols-3"
                >
                  <Input
                    label={`Member ${idx + 2} Name`}
                    required
                    value={member.fullName}
                    onChange={(e) =>
                      setTeamMembers((prev) =>
                        prev.map((m, i) => (i === idx ? { ...m, fullName: e.target.value } : m))
                      )
                    }
                  />
                  <Input
                    label="Mobile (+91)"
                    type="tel"
                    required
                    value={member.mobile}
                    onChange={(e) =>
                      setTeamMembers((prev) =>
                        prev.map((m, i) => (i === idx ? { ...m, mobile: e.target.value } : m))
                      )
                    }
                  />
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() =>
                        setTeamMembers((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="inline-flex min-h-11 items-center gap-1 text-xs font-bold text-[var(--red)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          <div className="flex flex-wrap justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/25 px-5 py-2 text-sm font-bold text-[var(--text)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back</span>
            </button>
            <button
              type="button"
              disabled={!step2Valid}
              onClick={() => setStep(3)}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-6 py-2.5 text-sm font-bold text-[var(--cream)] disabled:opacity-45"
            >
              <span>Review &amp; Consent</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </Card>
      ) : null}

      {step === 3 && feeBreakdown ? (
        <Card className="space-y-6 p-6 sm:p-8">
          <div>
            <Badge tone="gold">Step 3 · Review &amp; Payment</Badge>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
              Review Details &amp; Proceed to Payment
            </h2>
          </div>

          {closedEventAlert ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--rose)] bg-[var(--crimson-tint)] p-4 text-sm text-[var(--ivory)]"
            >
              <p>{closedEventAlert.message}</p>
              <button
                type="button"
                onClick={() => {
                  removeItem(closedEventAlert.slug);
                  setClosedEventAlert(null);
                  setStep(2);
                }}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--maroon)] px-4 py-1.5 text-xs font-bold text-[var(--cream)]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remove Closed Event</span>
              </button>
            </div>
          ) : null}

          <dl className="grid gap-4 rounded-[var(--radius-md)] bg-[var(--bg-alt)] p-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-bold text-[var(--text-muted)] uppercase">Participant</dt>
              <dd className="mt-0.5 font-bold text-[var(--text)]">
                {fullName} ({dob})
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold text-[var(--text-muted)] uppercase">Mobile &amp; Email</dt>
              <dd className="mt-0.5 font-bold text-[var(--text)]">
                {normalizeIndianMobile(mobile)} {email ? `· ${email}` : "· Email not provided"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold text-[var(--text-muted)] uppercase">College &amp; Dept</dt>
              <dd className="mt-0.5 font-bold text-[var(--text)]">
                {selectedCollegeRecord?.name} · {department} ({yearOfStudy})
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold text-[var(--text-muted)] uppercase">
                Selected Events ({selectedEvents.length} of {effectiveMaxEvents})
              </dt>
              <dd className="mt-0.5 font-bold text-[var(--text)]">
                {selectedEvents.map((e) => e.title).join(", ")}
              </dd>
            </div>
          </dl>

          <dl className="grid gap-3 rounded-[var(--radius-md)] border border-[var(--border-strong)]/15 bg-[var(--surface-card)] p-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-bold text-[var(--text-muted)] uppercase">
                Registration Fee (Max {effectiveMaxEvents} Events)
              </dt>
              <dd className="mt-1 font-[family-name:var(--font-mono)] text-lg font-bold text-[var(--text)]">
                {REGISTRATION_FEE_DISPLAY}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold text-[var(--blue-text)] uppercase">
                Total Payable{gstInclusive ? " (inclusive of GST)" : ""}
              </dt>
              <dd className="mt-1 font-[family-name:var(--font-mono)] text-2xl font-extrabold text-[var(--blue-text)]">
                {formatInrFromPaise(feeBreakdown.totalPaise)}
              </dd>
            </div>
          </dl>

          <label className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--border-strong)]/15 bg-[var(--bg-alt)] p-4 text-sm text-[var(--text)]">
            <input
              type="checkbox"
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[var(--blue)]"
            />
            <span>
              I confirm these registration details are accurate and accept the{" "}
              <Link href="/legal/terms" className="font-bold text-[var(--blue-text)] underline">
                Terms of Participation
              </Link>
              ,{" "}
              <Link href="/legal/privacy" className="font-bold text-[var(--blue-text)] underline">
                Privacy Notice
              </Link>
              , and{" "}
              <Link href="/legal/refund" className="font-bold text-[var(--blue-text)] underline">
                Refund &amp; Cancellation Policy
              </Link>{" "}
              (Consent version {CONSENT_VERSION}).
            </span>
          </label>

          {turnstileSiteKey ? (
            <div className="pt-1">
              <Script
                src="https://challenges.cloudflare.com/turnstile/v0/api.js"
                strategy="afterInteractive"
                onLoad={() => {
                  const target = document.getElementById("traces-register-turnstile");
                  if (target && window.turnstile) {
                    window.turnstile.render(target, {
                      sitekey: turnstileSiteKey,
                      callback: (t) => setTurnstileToken(t),
                    });
                  }
                }}
              />
              <div id="traces-register-turnstile" />
            </div>
          ) : null}

          <div className="flex flex-wrap justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/25 px-5 py-2 text-sm font-bold text-[var(--text)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Edit Events</span>
            </button>
            <button
              type="button"
              disabled={submitting || !consentAccepted}
              onClick={handlePayNow}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-ember px-7 py-2.5 text-sm font-extrabold text-[var(--night)] shadow-ember disabled:opacity-45"
            >
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              <span>
                {submitting
                  ? "Opening Checkout..."
                  : `Pay ${formatInrFromPaise(feeBreakdown.totalPaise)} & Register`}
              </span>
            </button>
          </div>
        </Card>
      ) : null}

      {step === 4 && confirmation ? (
        <Card accentVar="var(--teal)" className="space-y-6 p-6 sm:p-8">
          <div className="flex items-center gap-2 text-[var(--aqua)]">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
              Registration Confirmed!
            </h2>
          </div>

          <div className="rounded-[var(--radius-md)] border border-[var(--blue)]/25 bg-[var(--blue-tint)] p-5">
            <p className="text-xs font-bold tracking-wider text-[var(--blue-text)] uppercase">
              Your Permanent {siteConfig.name} Registration ID
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <span
                data-testid="confirmed-public-id"
                className="font-[family-name:var(--font-mono)] text-2xl font-extrabold text-[var(--text)]"
              >
                {confirmation.publicId}
              </span>
              <button
                type="button"
                onClick={handleCopyId}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-4 py-1.5 text-xs font-bold text-[var(--cream)]"
              >
                {copiedId ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedId ? "Copied" : "Copy ID"}</span>
              </button>
            </div>
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              Save this ID along with your Date of Birth to access your pass and acknowledgements
              anytime on Participant Lookup.
            </p>
          </div>

          <dl className="grid gap-4 rounded-[var(--radius-md)] bg-[var(--bg-alt)] p-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-bold text-[var(--text-muted)] uppercase">Participant</dt>
              <dd className="mt-0.5 font-bold text-[var(--text)]">
                {confirmation.participantName} · {confirmation.collegeName}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold text-[var(--text-muted)] uppercase">
                Amount Paid &amp; Gateway Receipt
              </dt>
              <dd className="mt-0.5 font-[family-name:var(--font-mono)] font-bold text-[var(--text)]">
                {confirmation.formattedAmount} · {confirmation.gatewayPaymentId}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-bold text-[var(--text-muted)] uppercase">Confirmed Events</dt>
              <dd className="mt-0.5 font-bold text-[var(--text)]">
                {confirmation.eventTitles.join(", ")}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/lookup"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-bold text-[var(--cream)]"
            >
              <span>Open Participant Lookup</span>
            </Link>
            <Link
              href="/acknowledgements/music"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/25 px-5 py-2 text-sm font-bold text-[var(--text)]"
            >
              <span>Music Acknowledgement</span>
            </Link>
            <Link
              href="/acknowledgements/dance"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/25 px-5 py-2 text-sm font-bold text-[var(--text)]"
            >
              <span>Dance Acknowledgement</span>
            </Link>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
