import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";
import { getSessionUser, isAuthConfigured } from "@/lib/auth/core";
import { evaluateAdminAccess } from "@/lib/admin-guard";
import { siteConfig } from "@/config/site";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "Admin Sign In",
    description: `Authorised organiser & staff portal login for ${siteConfig.name} '27.`,
    path: "/admin/login",
  }),
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; token?: string }>;
}) {
  const params = await searchParams;
  const authReady = isAuthConfigured();
  if (authReady) {
    const user = await getSessionUser();
    const evalRes = evaluateAdminAccess(user, { allowPendingMfaSetup: true });
    if (evalRes.ok) {
      const nextUrl =
        params.next && params.next.startsWith("/admin") ? params.next : "/admin";
      redirect(nextUrl);
    }
  }

  return (
    <main className="min-h-[75vh] bg-[var(--bg)] px-4 py-14 sm:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="text-center">
          <h1 className="text-display-lg text-[var(--text)]">
            {siteConfig.name} &apos;27 Admin Portal
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Staff verification &amp; digital ID administration.
          </p>
        </div>
        <AdminLoginClient
          nextPath={params.next ?? "/admin"}
          initialResetToken={params.token ?? null}
        />
      </div>
    </main>
  );
}
