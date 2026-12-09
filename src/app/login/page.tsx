import type { Metadata } from "next";
import { LoginClient } from "@/components/auth/LoginClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { isAuthConfigured } from "@/lib/auth";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Login",
  description: `Sign in to your ${siteConfig.name} 2027 Participant, College Coordinator, or Admin dashboard.`,
  path: "/login",
});

export default function LoginPage() {
  const authReady = isAuthConfigured();

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Login", path: "/login" },
        ])}
      />
      <main className="min-h-[70vh] bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-xl space-y-6 px-4 sm:px-8">
          <div>
            <Badge tone="purple">Account Access</Badge>
            <h1 className="text-display-lg mt-4 text-[var(--text)]">
              Sign In to {siteConfig.name}
            </h1>
            <p className="mt-2 text-base text-[var(--text-muted)]">
              Access your personal festival schedule, digital QR pass, achievements, or organizer
              tools.
            </p>
          </div>
          <LoginClient authReady={authReady} />
        </div>
      </main>
    </>
  );
}
