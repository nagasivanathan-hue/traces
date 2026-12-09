import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ProfileFormClient } from "@/components/dashboard/ProfileFormClient";
import { Card } from "@/components/ui";
import { getAuthenticatedParticipantBundle } from "@/lib/participant-session";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "My Profile",
    description: "View and update your TRACES 2027 participant profile details.",
    path: "/dashboard/profile",
  }),
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function DashboardProfilePage() {
  const bundle = await getAuthenticatedParticipantBundle();

  return (
    <DashboardShell bundle={bundle}>
      {bundle.participant ? (
        <ProfileFormClient participant={bundle.participant} />
      ) : (
        <Card className="p-6">
          <p className="text-sm text-[var(--text-muted)]">
            No participant registration is linked to {bundle.userEmail} yet.
          </p>
        </Card>
      )}
    </DashboardShell>
  );
}
