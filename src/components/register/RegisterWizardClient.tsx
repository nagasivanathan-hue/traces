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
  Copy,
  CreditCard,
  Plus,
  Trash2,
} from "lucide-react";
import { Mascot } from "@/components/graphics";
import { Badge, Card, Chip, Input, useToast } from "@/components/ui";
import {
  BASE_FEE_PAISE,
  buildFeeShortLine,
  calculateRegistrationFeePaise,
  EXTRA_EVENT_FEE_PAISE,
  formatInrFromPaise,
  INCLUDED_EVENTS,
} from "@/config/pricing";
import { siteConfig } from "@/config/site";
import { LION_PALETTE } from "@/lib/contrast";
import type { PublicEventItem } from "@/lib/public-data";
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
  email: string;
  collegeSelection: string;
  collegeOther: string;
  department: string;
  yearOfStudy: string;
  selectedSlugs: string[];
  teamName: string;
  teamMembers: TeamMemberDraft[];
}

const DRAFT_STORAGE_KEY = "traces27_reg_draft_v2";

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
  maxEvents,
  gstInclusive = false,
  initialEventSlug,
  turnstileSiteKey = null,
}: {
  events: PublicEventItem[];
  colleges: ApprovedCollegeOption[];
  maxEvents: number;
  gstInclusive?: boolean;
  initialEventSlug?: string;
  turnstileSiteKey?: string | null;
}) {
  const { pushToast } = useToast();
  const resolvedInitial =
    events.find((e) => e.slug === initialEventSlug)?.slug ?? "";

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [submitting, setSubmitting] = useState(false);

  const [fullName, setFullName] = useState("");
  const [dob, setDob] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [collegeSearch, setCollegeSearch] = useState("");
  const [collegeSelection, setCollegeSelection] = useState<string>(
    colleges[0]?.id ? String(colleges[0].id) : "other"
  );
  const [collegeOther, setCollegeOther] = useState("");
  const [department, setDepartment] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState("");

  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(
    resolvedInitial ? [resolvedInitial] : []
  );
  const [teamName, setTeamName] = useState("");
  const [teamMembers, setTeamMembers] = useState<TeamMemberDraft[]>([]);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [confirmation, setConfirmation] = useState<ConfirmationRecord | null>(null);
  const [copiedId, setCopiedId] = useState(false);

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
        if (draft.email) setEmail(draft.email);
        if (draft.collegeSelection) setCollegeSelection(draft.collegeSelection);
        if (draft.collegeOther) setCollegeOther(draft.collegeOther);
        if (draft.department) setDepartment(draft.department);
        if (draft.yearOfStudy) setYearOfStudy(draft.yearOfStudy);
        if (Array.isArray(draft.selectedSlugs) && draft.selectedSlugs.length > 0) {
          setSelectedSlugs(draft.selectedSlugs.slice(0, maxEvents));
        }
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
  }, [maxEvents]);

  // Autosave draft to sessionStorage
  useEffect(() => {
    if (confirmation) return;
    try {
      const payload: PersistedDraft = {
        step: step === 4 ? 3 : step,
        fullName,
        dob,
        mobile,
        email,
        collegeSelection,
        collegeOther,
        department,
        yearOfStudy,
        selectedSlugs,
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
    email,
    collegeSelection,
    collegeOther,
    department,
    yearOfStudy,
    selectedSlugs,
    teamName,
    teamMembers,
    confirmation,
  ]);

  const filteredColleges = useMemo(() => {
    const q = collegeSearch.trim().toLowerCase();
    if (!q) return colleges;
    return colleges.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.city?.toLowerCase().includes(q) ?? false)
    );
  }, [colleges, collegeSearch]);

  const selectedCollegeRecord = useMemo(
    () => colleges.find((c) => String(c.id) === collegeSelection),
    [colleges, collegeSelection]
  );

  const resolvedCollegeDisplay =
    collegeSelection === "other"
      ? collegeOther.trim()
      : selectedCollegeRecord?.name ?? collegeOther.trim();

  const selectedEvents = useMemo(
    () => events.filter((ev) => selectedSlugs.includes(ev.slug)),
    [events, selectedSlugs]
  );

  const conflictReport = useMemo(
    () => analyzeScheduleConflicts(selectedEvents, 15),
    [selectedEvents]
  );

  const feeBreakdown = useMemo(() => {
    if (selectedSlugs.length === 0) return null;
    return calculateRegistrationFeePaise({
      eventCount: selectedSlugs.length,
      maxEvents,
    });
  }, [selectedSlugs.length, maxEvents]);

  const requiresTeamDetails = selectedEvents.some((e) => e.mode === "team" || e.teamSize.max > 1);
  const teamEventWithMin = selectedEvents.find((e) => e.mode === "team");
  const totalMembers = 1 + teamMembers.length;
  const teamSizeOk = teamEventWithMin
    ? totalMembers >= teamEventWithMin.teamSize.min &&
      totalMembers <= teamEventWithMin.teamSize.max
    : true;

  const mobileValid = Boolean(normalizeIndianMobile(mobile));
  const emailValid = !email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const dobValid = /^\d{4}-\d{2}-\d{2}$/.test(dob.trim());
  const collegeValid =
    collegeSelection !== "other" ? Boolean(selectedCollegeRecord) : collegeOther.trim().length >= 2;

  const step1Valid =
    fullName.trim().length >= 2 &&
    dobValid &&
    mobileValid &&
    emailValid &&
    collegeValid &&
    department.trim().length >= 2 &&
    yearOfStudy.trim().length >= 1;

  const step2Valid =
    selectedSlugs.length >= 1 &&
    selectedSlugs.length <= maxEvents &&
    conflictReport.overlaps.length === 0 &&
    teamSizeOk;

  const toggleEvent = (slug: string) => {
    if (selectedSlugs.includes(slug)) {
      setSelectedSlugs((prev) => prev.filter((s) => s !== slug));
      return;
    }
    if (selectedSlugs.length >= maxEvents) {
      pushToast(`You can select at most ${maxEvents} competitions.`, "warning");
      return;
    }
    const candidateEvent = events.find((e) => e.slug === slug);
    if (!candidateEvent) return;
    const hypothetical = analyzeScheduleConflicts([...selectedEvents, candidateEvent], 15);
    if (hypothetical.overlaps.length > 0) {
      pushToast(
        `${candidateEvent.title} overlaps with an already selected competition.`,
        "error"
      );
      return;
    }
    setSelectedSlugs((prev) => [...prev, slug]);
  };

  const handlePayNow = async () => {
    if (!consentAccepted) {
      pushToast("Accept the Terms, Privacy Notice, and Refund Policy first.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const parsedCollegeId =
        collegeSelection !== "other" && Number.isInteger(Number(collegeSelection))
          ? Number(collegeSelection)
          : null;

      const orderRes = await fetch("/api/registrations/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          dob: dob.trim(),
          mobile: mobile.trim(),
          email: email.trim(),
          collegeId: parsedCollegeId,
          collegeOther: parsedCollegeId ? undefined : resolvedCollegeDisplay,
          department: department.trim(),
          yearOfStudy: yearOfStudy.trim(),
          eventSlugs: selectedSlugs,
          teamName: teamName.trim() || undefined,
          teamMembers,
          consentAccepted: true,
          consentVersion: CONSENT_VERSION,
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
      };

      if (!orderRes.ok || !orderJson.gatewayOrderId || !orderJson.gatewayKeyId) {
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
        name: `${siteConfig.name} '27`,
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
            setConfirmation({
              publicId: verifyJson.publicId,
              participantName: verifyJson.participantName ?? fullName,
              collegeName: verifyJson.collegeName ?? resolvedCollegeDisplay,
              eventTitles: verifyJson.eventTitles ?? [],
              formattedAmount:
                verifyJson.formattedAmount ??
                (feeBreakdown ? formatInrFromPaise(feeBreakdown.totalPaise) : "₹531"),
              gatewayPaymentId: verifyJson.gatewayPaymentId ?? resp.razorpay_payment_id ?? "",
              gatewayOrderId: verifyJson.gatewayOrderId ?? resp.razorpay_order_id ?? "",
            });
            setStep(4);
            pushToast("Payment verified! Your TRACES '27 ID is confirmed.", "success");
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
      pushToast("Participant ID copied to clipboard.", "success");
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
            <Badge tone="blue">Step 1 · Autosaved</Badge>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
              Participant Details
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Your Date of Birth + permanent Participant ID will be your credentials on Participant
              Lookup.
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
            <Input
              label="Email Address (Optional)"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Only if you want an email receipt"
              error={email && !emailValid ? "Enter a valid email address" : undefined}
            />
          </div>

          <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border-strong)]/12 bg-[var(--bg-alt)] p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Search Approved Colleges"
                value={collegeSearch}
                onChange={(e) => setCollegeSearch(e.target.value)}
                placeholder="Filter college list..."
              />
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-[var(--text)]">
                  Select College <span className="text-[var(--red)]">*</span>
                </span>
                <select
                  value={collegeSelection}
                  onChange={(e) => setCollegeSelection(e.target.value)}
                  className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--surface-card)] px-3 text-sm font-semibold text-[var(--text)]"
                >
                  {filteredColleges.map((col) => (
                    <option key={col.id ?? col.name} value={col.id ? String(col.id) : "other"}>
                      {col.name}
                      {col.city ? ` (${col.city})` : ""}
                    </option>
                  ))}
                  <option value="other">Other (My college is not listed — submit for approval)</option>
                </select>
              </label>
            </div>
            {collegeSelection === "other" ? (
              <Input
                label="Enter Your Full College Name"
                required
                value={collegeOther}
                onChange={(e) => setCollegeOther(e.target.value)}
                placeholder="Official college name (queued for admin approval)"
              />
            ) : null}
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
              <Badge tone="purple">Step 2 · Up to {maxEvents} Events</Badge>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
                Select Competitions
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{buildFeeShortLine(gstInclusive)}</p>
            </div>
            <div className="rounded-[var(--radius-md)] border border-[var(--blue)]/25 bg-[var(--blue-tint)] px-4 py-2 text-right">
              <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--blue-text)] uppercase">
                Selected: {selectedSlugs.length} / {maxEvents}
              </p>
              <p
                data-testid="wizard-live-total"
                className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]"
              >
                {feeBreakdown ? formatInrFromPaise(feeBreakdown.totalPaise) : "₹0"}
              </p>
            </div>
          </div>

          {conflictReport.overlaps.length > 0 ? (
            <div
              role="alert"
              className="rounded-[var(--radius-md)] border border-[var(--crimson)] bg-[var(--crimson-tint)] p-4 text-sm text-[var(--text)]"
            >
              <p className="flex items-center gap-2 font-bold text-[var(--red)]">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                <span>Schedule Overlap Blocked</span>
              </p>
              <p className="mt-1 text-xs">
                {conflictReport.conflicts.map((c) => c.message).join(" ")}
              </p>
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
                    const isClosed = ev.registrationOpen === false;
                    return (
                      <Chip
                        key={ev.slug}
                        selected={selected}
                        disabled={isClosed && !selected}
                        onClick={() => {
                          if (!isClosed || selected) toggleEvent(ev.slug);
                        }}
                      >
                        <span>{ev.title}</span>
                        <span className="ml-1.5 text-[10px] opacity-75">
                          (D{ev.day} · {ev.mode === "team" ? "Team" : "Solo"}
                          {ev.maxParticipants ? ` · Cap ${ev.maxParticipants}` : ""}
                          {isClosed ? " · Closed" : ""})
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
                    {teamEventWithMin
                      ? `${teamEventWithMin.title} requires ${teamEventWithMin.teamSize.min}–${teamEventWithMin.teamSize.max} total members (including you).`
                      : "Add team members if participating in a group competition."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setTeamMembers((prev) => [
                      ...prev,
                      { fullName: "", mobile: "", collegeName: resolvedCollegeDisplay },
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
                {normalizeIndianMobile(mobile)} {email ? `· ${email}` : "· No email provided"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold text-[var(--text-muted)] uppercase">College &amp; Dept</dt>
              <dd className="mt-0.5 font-bold text-[var(--text)]">
                {resolvedCollegeDisplay} · {department} ({yearOfStudy})
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold text-[var(--text-muted)] uppercase">
                Selected Events ({selectedEvents.length})
              </dt>
              <dd className="mt-0.5 font-bold text-[var(--text)]">
                {selectedEvents.map((e) => e.title).join(", ")}
              </dd>
            </div>
          </dl>

          <dl className="grid gap-3 rounded-[var(--radius-md)] border border-[var(--border-strong)]/15 bg-[var(--surface-card)] p-5 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs font-bold text-[var(--text-muted)] uppercase">
                Base Fee (up to {INCLUDED_EVENTS} events)
              </dt>
              <dd className="mt-1 font-[family-name:var(--font-mono)] text-lg font-bold text-[var(--text)]">
                {formatInrFromPaise(BASE_FEE_PAISE)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold text-[var(--text-muted)] uppercase">
                Extra Events ({feeBreakdown.extraEventCount} × {formatInrFromPaise(EXTRA_EVENT_FEE_PAISE)})
              </dt>
              <dd className="mt-1 font-[family-name:var(--font-mono)] text-lg font-bold text-[var(--text)]">
                {formatInrFromPaise(feeBreakdown.extraFeePaise)}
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
          <div className="flex flex-wrap items-center gap-4">
            <Mascot variant="expr-3" size="sm" decorative />
            <div className="flex items-center gap-2 text-[var(--aqua)]">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
                Registration Confirmed!
              </h2>
            </div>
          </div>

          <div className="rounded-[var(--radius-md)] border border-[var(--blue)]/25 bg-[var(--blue-tint)] p-5">
            <p className="text-xs font-bold tracking-wider text-[var(--blue-text)] uppercase">
              Your Permanent TRACES &apos;27 Participant ID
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
              Save this ID along with your Date of Birth to check your events anytime on Participant
              Lookup.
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
              href="/schedule"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/25 px-5 py-2 text-sm font-bold text-[var(--text)]"
            >
              <span>View Festival Schedule</span>
            </Link>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
