"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Plus,
  Trash2,
} from "lucide-react";
import { DigitalPassCard, type DigitalPassData } from "@/components/pass/DigitalPassCard";
import { Badge, Card, Chip, Input, useToast } from "@/components/ui";
import { siteConfig } from "@/config/site";
import type { EventItem } from "@/data/events";
import { analyzeScheduleConflicts } from "@/lib/shortlist";

interface TeamMemberDraft {
  fullName: string;
  email: string;
  phone: string;
  collegeName: string;
}

export function RegisterWizardClient({
  events,
  initialEventSlug,
}: {
  events: EventItem[];
  initialEventSlug?: string;
}) {
  const { pushToast } = useToast();
  const resolvedInitial =
    events.find((e) => e.slug === initialEventSlug)?.slug ?? events[0]?.slug ?? "";

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [submitting, setSubmitting] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [collegeType, setCollegeType] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("Tamil Nadu");
  const [department, setDepartment] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState("");

  const [primaryEventSlug, setPrimaryEventSlug] = useState(resolvedInitial);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(
    resolvedInitial ? [resolvedInitial] : []
  );
  const [teamName, setTeamName] = useState("");
  const [teamMembers, setTeamMembers] = useState<TeamMemberDraft[]>([]);
  const [utrReference, setUtrReference] = useState("");

  const [confirmationPass, setConfirmationPass] = useState<DigitalPassData | null>(null);

  const primaryEvent = useMemo(
    () => events.find((e) => e.slug === primaryEventSlug) ?? events[0],
    [events, primaryEventSlug]
  );

  const selectedEvents = useMemo(() => {
    const slugs = new Set([primaryEventSlug, ...selectedSlugs]);
    return events.filter((ev) => slugs.has(ev.slug));
  }, [events, primaryEventSlug, selectedSlugs]);

  const conflictReport = useMemo(
    () => analyzeScheduleConflicts(selectedEvents, 15),
    [selectedEvents]
  );

  const totalMembers = 1 + teamMembers.length;
  const teamValid = primaryEvent
    ? totalMembers >= primaryEvent.teamSize.min &&
      totalMembers <= primaryEvent.teamSize.max
    : false;

  const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const phoneLooksValid = /^[+\d][\d\s-]{6,18}$/.test(phone.trim());
  const step1Valid =
    fullName.trim().length >= 2 &&
    emailLooksValid &&
    phoneLooksValid &&
    collegeName.trim().length >= 2;

  const toggleExtraEvent = (slug: string) => {
    if (slug === primaryEventSlug) return;
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const addTeamMember = () => {
    if (!primaryEvent || totalMembers >= primaryEvent.teamSize.max) return;
    setTeamMembers((prev) => [
      ...prev,
      { fullName: "", email: "", phone: "", collegeName },
    ]);
  };

  const updateMember = (idx: number, field: keyof TeamMemberDraft, value: string) => {
    setTeamMembers((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, [field]: value } : m))
    );
  };

  const removeMember = (idx: number) => {
    setTeamMembers((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async () => {
    if (!primaryEvent) return;
    setSubmitting(true);
    try {
      const uniqueSlugs = Array.from(new Set([primaryEvent.slug, ...selectedSlugs]));
      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          gender: gender || undefined,
          collegeName,
          collegeType: collegeType || undefined,
          city: city || undefined,
          state: stateName || undefined,
          department: department || undefined,
          yearOfStudy: yearOfStudy || undefined,
          primaryEventSlug: primaryEvent.slug,
          selectedEventSlugs: uniqueSlugs,
          teamName: teamName || undefined,
          teamMembers,
          utrReference: utrReference || undefined,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        pass?: DigitalPassData;
      };
      if (!res.ok || !json.pass) {
        pushToast(json.error ?? "Unable to save registration.", "error");
        return;
      }
      setConfirmationPass(json.pass);
      setStep(5);
      pushToast(`Registered! Pass ${json.pass.participantCode} generated.`, "success");
    } catch {
      pushToast("Network error while submitting registration.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="p-6 sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ink)]/10 pb-4">
        <Badge tone="ink">Step {step} of 5</Badge>
        <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--muted)]">
          One-Pass Fee: {siteConfig.registrationFee.display} ({siteConfig.registrationFee.note})
        </p>
      </div>

      {step === 1 ? (
        <div className="space-y-4">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--ink)]">
            Personal &amp; College Information
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full Name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <Input
              label="Email Address"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Mobile Number"
              type="tel"
              required
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Input
              label="College / Institution Name"
              required
              value={collegeName}
              onChange={(e) => setCollegeName(e.target.value)}
            />
            <Input
              label="Department"
              placeholder="e.g. CSE / Commerce"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            />
            <Input
              label="Year of Study"
              placeholder="e.g. III Year"
              value={yearOfStudy}
              onChange={(e) => setYearOfStudy(e.target.value)}
            />
            <Input
              label="City"
              placeholder="e.g. Madurai"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            <Input
              label="State"
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
            />
            <Input
              label="College Type (optional)"
              placeholder="Engineering / Arts & Science"
              value={collegeType}
              onChange={(e) => setCollegeType(e.target.value)}
            />
            <Input
              label="Gender (optional)"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
            />
          </div>
          <div className="flex justify-end pt-4">
            <button
              type="button"
              disabled={!step1Valid}
              onClick={() => setStep(2)}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-6 py-2.5 text-sm font-semibold text-[var(--ivory)] disabled:opacity-50"
            >
              <span>Continue to Event Selection</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-5">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--ink)]">
            Select Competitions &amp; Check Conflicts
          </h2>

          <label className="block">
            <span className="mb-1.5 block text-xs font-bold tracking-wider text-[var(--muted)] uppercase">
              Primary Competition
            </span>
            <select
              value={primaryEventSlug}
              onChange={(e) => {
                const nextSlug = e.target.value;
                setPrimaryEventSlug(nextSlug);
                if (!selectedSlugs.includes(nextSlug)) {
                  setSelectedSlugs((prev) => [nextSlug, ...prev]);
                }
              }}
              className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--ink)]/20 bg-[var(--ivory)] px-3 py-2 text-sm font-semibold text-[var(--ink)]"
            >
              {events.map((ev) => (
                <option key={ev.slug} value={ev.slug}>
                  {ev.title} (Day {ev.day} · {ev.timeDisplay ?? "TBA"} · {ev.teamSize.min === ev.teamSize.max ? `${ev.teamSize.min}` : `${ev.teamSize.min}–${ev.teamSize.max}`} member{ev.teamSize.max > 1 ? "s" : ""})
                </option>
              ))}
            </select>
          </label>

          {primaryEvent?.eligibility ? (
            <div className="rounded-[var(--radius-md)] border border-[var(--ink)]/12 bg-[var(--paper)] p-3 text-xs text-[var(--ink)]">
              <strong>Eligibility Requirement:</strong> {primaryEvent.eligibility}
            </div>
          ) : null}

          {primaryEvent && primaryEvent.teamSize.max > 1 ? (
            <div className="space-y-4 rounded-[var(--radius-md)] border border-[var(--ink)]/12 bg-[var(--paper)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-[var(--ink)]">
                  Team Members ({totalMembers} / {primaryEvent.teamSize.min}–{primaryEvent.teamSize.max})
                </p>
                <button
                  type="button"
                  onClick={addTeamMember}
                  disabled={totalMembers >= primaryEvent.teamSize.max}
                  className="inline-flex min-h-10 items-center gap-1 rounded-[var(--radius-pill)] bg-[var(--ink)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ivory)] disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Member</span>
                </button>
              </div>
              <Input
                label="Team Name (optional)"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
              />
              {teamMembers.map((member, idx) => (
                <div
                  key={idx}
                  className="space-y-3 rounded-[var(--radius-md)] border border-[var(--ink)]/10 bg-[var(--ivory)] p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--muted)]">
                      Member #{idx + 2}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeMember(idx)}
                      aria-label={`Remove member ${idx + 2}`}
                      className="text-xs font-semibold text-[var(--crimson-deep)] hover:underline"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Input
                      label="Name"
                      required
                      value={member.fullName}
                      onChange={(e) => updateMember(idx, "fullName", e.target.value)}
                    />
                    <Input
                      label="Email"
                      type="email"
                      required
                      value={member.email}
                      onChange={(e) => updateMember(idx, "email", e.target.value)}
                    />
                    <Input
                      label="Phone"
                      type="tel"
                      required
                      value={member.phone}
                      onChange={(e) => updateMember(idx, "phone", e.target.value)}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          <div>
            <p className="mb-2 text-xs font-bold tracking-wider text-[var(--muted)] uppercase">
              Additional Competitions Covered by One Pass
            </p>
            <div className="flex flex-wrap gap-2">
              {events.map((ev) => (
                <Chip
                  key={ev.slug}
                  selected={selectedSlugs.includes(ev.slug) || ev.slug === primaryEventSlug}
                  onClick={() => toggleExtraEvent(ev.slug)}
                >
                  {ev.title}
                </Chip>
              ))}
            </div>
          </div>

          {/* 3-Tier Conflict Detector */}
          <div
            role={conflictReport.overallSeverity === "overlap_error" ? "alert" : "status"}
            className={
              conflictReport.overallSeverity === "overlap_error"
                ? "rounded-[var(--radius-md)] border border-[var(--crimson-deep)]/40 bg-[var(--crimson-deep)]/10 p-4 text-sm text-[var(--crimson-deep)]"
                : conflictReport.overallSeverity === "buffer_warning"
                  ? "rounded-[var(--radius-md)] border border-[var(--orange-deep)]/40 bg-[var(--gold)]/20 p-4 text-sm text-[var(--ink)]"
                  : "rounded-[var(--radius-md)] border border-[var(--teal)]/40 bg-[var(--teal)]/15 p-3 text-xs font-semibold text-[var(--ink)]"
            }
          >
            {conflictReport.overallSeverity === "none" ? (
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[var(--teal)]" aria-hidden="true" />
                <span>No schedule conflicts detected across your {selectedEvents.length} selected event(s).</span>
              </p>
            ) : (
              <div>
                <p className="flex items-center gap-2 font-bold">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {conflictReport.overallSeverity === "overlap_error"
                      ? "Schedule Conflict Detected — Events overlap"
                      : "Tight Transition Buffer Warning (< 15 min)"}
                  </span>
                </p>
                <ul className="mt-1 list-disc pl-5 text-xs">
                  {conflictReport.conflicts.map((c) => (
                    <li key={`${c.a.slug}-${c.b.slug}`}>{c.message}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-between gap-3 pt-4">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ink)]/20 px-5 py-2 text-sm font-semibold text-[var(--ink)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back</span>
            </button>
            <button
              type="button"
              disabled={!teamValid}
              onClick={() => setStep(3)}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-6 py-2.5 text-sm font-semibold text-[var(--ivory)] disabled:opacity-50"
            >
              <span>Review Summary</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-4">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--ink)]">
            Review Registration Summary
          </h2>
          <dl className="grid gap-3 rounded-[var(--radius-md)] bg-[var(--paper)] p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-bold text-[var(--muted)] uppercase">Participant</dt>
              <dd className="font-semibold text-[var(--ink)]">{fullName}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold text-[var(--muted)] uppercase">College</dt>
              <dd className="font-semibold text-[var(--ink)]">{collegeName}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold text-[var(--muted)] uppercase">Selected Events</dt>
              <dd className="font-semibold text-[var(--ink)]">
                {selectedEvents.map((e) => e.title).join(", ")}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold text-[var(--muted)] uppercase">Festival Pass Fee</dt>
              <dd className="font-extrabold text-[var(--blue)]">
                {siteConfig.registrationFee.display} ({siteConfig.registrationFee.note})
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap justify-between gap-3 pt-4">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ink)]/20 px-5 py-2 text-sm font-semibold text-[var(--ink)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Edit Events</span>
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-6 py-2.5 text-sm font-semibold text-[var(--ivory)]"
            >
              <span>Proceed to Payment Reference</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {step === 4 ? (
        <div className="space-y-4">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--ink)]">
            Payment &amp; Confirmation
          </h2>
          <p className="text-sm text-[var(--muted)]">
            Enter your UPI / transaction reference (UTR) after paying{" "}
            {siteConfig.registrationFee.display} so the finance desk can verify your pass, or leave
            blank to record a pending registration before deadline.
          </p>
          <Input
            label="UTR / Payment Reference ID"
            placeholder="e.g. 402391827364"
            value={utrReference}
            onChange={(e) => setUtrReference(e.target.value)}
          />
          <div className="flex flex-wrap justify-between gap-3 pt-4">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ink)]/20 px-5 py-2 text-sm font-semibold text-[var(--ink)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back</span>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--magenta-deep)] px-6 py-2.5 text-sm font-semibold text-[var(--ivory)] disabled:opacity-50"
            >
              <span>{submitting ? "Saving to Database…" : "Complete Registration"}</span>
            </button>
          </div>
        </div>
      ) : null}

      {step === 5 && confirmationPass ? (
        <div className="space-y-6">
          <div className="text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[var(--teal)]" aria-hidden="true" />
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--ink)]">
              Registration Confirmed · {confirmationPass.participantCode}
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Save or download your TRACES &apos;27 Digital Pass below and keep your Participant ID
              handy.
            </p>
          </div>

          <DigitalPassCard pass={confirmationPass} />

          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--ink)] px-6 py-2.5 text-sm font-semibold text-[var(--ivory)]"
            >
              <span>Go to Participant Dashboard</span>
            </Link>
            <Link
              href="/schedule"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--ink)]/20 px-6 py-2.5 text-sm font-semibold text-[var(--ink)]"
            >
              <span>View Personal Schedule</span>
            </Link>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
