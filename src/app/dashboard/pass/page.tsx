import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { DigitalPassCard } from "@/components/pass/DigitalPassCard";
import { Card } from "@/components/ui";
import { requireParticipantBundleOrRedirect } from "@/lib/participant-session";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "View-Only Verification Pass",
    description: "Display your official view-only TRACES 2027 QR verification pass at campus check-in.",
    path: "/dashboard/pass",
  }),
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function DashboardPassPage() {
  const bundle = await requireParticipantBundleOrRedirect("/dashboard/pass");

  return (
    <DashboardShell bundle={bundle}>
      {bundle.pass ? (
        <DigitalPassCard pass={bundle.pass} />
      ) : (
        <Card className="p-6">
          <p className="text-sm text-[var(--text-muted)]">
            No verification pass is active for your record yet. Once your registration is confirmed,
            your permanent TRACESTONE_27 verification pass appears here (view-only; file downloads
            are available exclusively through authorised desk administrators).
          </p>
        </Card>
      )}
    </DashboardShell>
  );
}
