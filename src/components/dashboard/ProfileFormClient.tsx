"use client";

import { useState } from "react";
import { Card, Input, useToast } from "@/components/ui";
import type { AuthenticatedParticipantBundle } from "@/lib/participant-session";

export function ProfileFormClient({
  participant,
}: {
  participant: NonNullable<AuthenticatedParticipantBundle["participant"]>;
}) {
  const { pushToast } = useToast();
  const [phone, setPhone] = useState(participant.phone);
  const [department, setDepartment] = useState(participant.department ?? "");
  const [yearOfStudy, setYearOfStudy] = useState(participant.yearOfStudy ?? "");
  const [city, setCity] = useState(participant.city ?? "");
  const [stateName, setStateName] = useState(participant.state ?? "");
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/dashboard/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          department,
          yearOfStudy,
          city,
          state: stateName,
        }),
      });
      if (!res.ok) {
        pushToast("Unable to update profile details.", "error");
        return;
      }
      pushToast("Profile updated.", "success");
    } catch {
      pushToast("Network error saving profile.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-6">
      <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
        Personal &amp; College Information
      </h2>
      <dl className="mt-4 grid gap-3 rounded-[var(--radius-md)] bg-[var(--bg-alt)] p-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs font-bold text-[var(--text-muted)] uppercase">Participant ID</dt>
          <dd className="font-[family-name:var(--font-mono)] font-extrabold text-[var(--magenta-text)]">
            {participant.participantCode}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-bold text-[var(--text-muted)] uppercase">Email</dt>
          <dd className="font-semibold text-[var(--text)]">{participant.email}</dd>
        </div>
        <div>
          <dt className="text-xs font-bold text-[var(--text-muted)] uppercase">College</dt>
          <dd className="font-semibold text-[var(--text)]">{participant.collegeName}</dd>
        </div>
      </dl>

      <form onSubmit={handleSave} className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Mobile Number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <Input
            label="Department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          />
          <Input
            label="Year of Study"
            value={yearOfStudy}
            onChange={(e) => setYearOfStudy(e.target.value)}
          />
          <Input
            label="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
          <Input
            label="State"
            value={stateName}
            onChange={(e) => setStateName(e.target.value)}
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-11 items-center rounded-[var(--radius-pill)] bg-[var(--blue)] px-6 py-2 text-sm font-bold text-white disabled:opacity-50"
        >
          <span>{saving ? "Saving…" : "Save Changes"}</span>
        </button>
      </form>
    </Card>
  );
}
