import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { DigitalPassCard } from "@/components/pass/DigitalPassCard";
import { Card } from "@/components/ui";
import { getAuthenticatedParticipantBundle } from "@/lib/participant-session";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "My Digital Pass",
    description: "Download or share your official TRACES 2027 QR identity pass.",
    path: "/dashboard/pass",
  }),
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function DashboardPassPage() {
  const bundle = await getAuthenticatedParticipantBundle();

  return (
    <DashboardShell bundle={bundle}>
      {bundle.pass ? (
        <DigitalPassCard pass={bundle.pass} />
      ) : (
        <Card className="p-6">
          <p className="text-sm text-[var(--text-muted)]">
            No digital QR pass is active for your account yet. Complete registration to receive your
            permanent TRACES27-XXXXX pass.
          </p>
        </Card>
      )}
    </DashboardShell>
  );
}
