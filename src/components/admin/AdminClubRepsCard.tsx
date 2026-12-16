"use client";

import { useEffect, useState } from "react";
import { Users } from "lucide-react";
import { Badge, Card, Input, useToast } from "@/components/ui";
import { CLUB_NAMES, DEFAULT_CLUB_REPRESENTATIVES, type ClubRepresentative } from "@/data/team";

export function AdminClubRepsCard() {
  const { pushToast } = useToast();
  const [reps, setReps] = useState<ClubRepresentative[]>(DEFAULT_CLUB_REPRESENTATIVES);
  const [savingClub, setSavingClub] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/club-representatives")
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { representatives?: ClubRepresentative[] } | null) => {
        if (cancelled || !json?.representatives?.length) return;
        const byClub = new Map(json.representatives.map((r) => [r.club, r]));
        setReps(
          CLUB_NAMES.map((club, idx) => {
            return (
              byClub.get(club) ?? {
                id: idx + 1,
                club,
                name: "To be announced",
                designation: `${club} Club Representative`,
                photoUrl: null,
                displayOrder: idx + 1,
                active: true,
              }
            );
          })
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const updateField = (
    club: string,
    field: "name" | "designation" | "photoUrl",
    value: string
  ) => {
    setReps((prev) =>
      prev.map((row) => (row.club === club ? { ...row, [field]: value } : row))
    );
  };

  const saveClub = async (rep: ClubRepresentative) => {
    setSavingClub(rep.club);
    try {
      const res = await fetch("/api/admin/club-representatives", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          club: rep.club,
          name: rep.name.trim() || "To be announced",
          designation: rep.designation.trim() || `${rep.club} Club Representative`,
          photoUrl: rep.photoUrl?.trim() || null,
          displayOrder: rep.displayOrder,
          active: rep.active,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        pushToast(json.error ?? `Failed to update ${rep.club}.`, "error");
        return;
      }
      pushToast(`Saved ${rep.club} representative.`, "success");
    } finally {
      setSavingClub(null);
    }
  };

  return (
    <Card className="space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[var(--amber)]">
          <Users className="h-5 w-5" aria-hidden="true" />
          <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
            Meet Our Team — Club Representatives (9 Clubs)
          </h2>
        </div>
        <Badge tone="gold">1 Representative / Club</Badge>
      </div>
      <p className="text-xs text-[var(--text-muted)]">
        Updates appear immediately in the Meet Our Team grid on <code className="text-[var(--text)]">/team</code>.
      </p>

      <div className="grid gap-3 md:grid-cols-2">
        {reps.map((rep) => (
          <div
            key={rep.club}
            className="space-y-2.5 rounded-[var(--radius-md)] border border-[var(--border-strong)]/15 bg-[var(--bg-alt)] p-3.5"
          >
            <div className="flex items-center justify-between">
              <Badge tone="magenta">{rep.club}</Badge>
              <button
                type="button"
                disabled={savingClub === rep.club}
                onClick={() => saveClub(rep)}
                className="min-h-8 rounded-[var(--radius-pill)] bg-ember px-3 py-1 text-xs font-extrabold text-[var(--night)] shadow-ember disabled:opacity-50"
              >
                {savingClub === rep.club ? "Saving..." : "Save"}
              </button>
            </div>
            <Input
              label="Representative Name"
              value={rep.name}
              onChange={(e) => updateField(rep.club, "name", e.target.value)}
            />
            <Input
              label="Designation"
              value={rep.designation}
              onChange={(e) => updateField(rep.club, "designation", e.target.value)}
            />
            <Input
              label="Photo URL (optional)"
              placeholder="/images/... or https://..."
              value={rep.photoUrl ?? ""}
              onChange={(e) => updateField(rep.club, "photoUrl", e.target.value)}
            />
          </div>
        ))}
      </div>
    </Card>
  );
}
