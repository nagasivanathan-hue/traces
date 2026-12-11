import type { Metadata } from "next";
import { LoginClient } from "@/components/auth/LoginClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { isAuthConfigured } from "@/lib/auth";
import { getEnv } from "@/lib/env";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "Portal & Staff Sign In",
    description: `Participant ID + DOB portal link and authorised Organiser / Coordinator sign-in for ${siteConfig.name} 2027.`,
    path: "/login",
  }),
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const authReady = isAuthConfigured();
  const turnstileSiteKey = getEnv().TURNSTILE_SITE_KEY || null;

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Portal & Sign In", path: "/login" },
        ])}
      />
      <main className="min-h-[70vh] bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-8">
          <div>
            <Badge tone="purple">Unified Access Portal</Badge>
            <h1 className="text-display-lg mt-4 text-[var(--text)]">
              Sign In to {siteConfig.name}
            </h1>
            <p className="mt-2 text-base text-[var(--text-muted)]">
              Participants access their schedule, pass, and live status using{" "}
              <strong>Participant ID + Date of Birth</strong>. Staff and College Coordinators sign
              in below with allowlisted credentials and 2FA.
            </p>
          </div>
          <LoginClient authReady={authReady} turnstileSiteKey={turnstileSiteKey} />
        </div>
      </main>
    </>
  );
}
