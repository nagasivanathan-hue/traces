import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import {
  Bricolage_Grotesque,
  JetBrains_Mono,
  Kaushan_Script,
  Noto_Sans_Tamil,
  Playfair_Display,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import {
  MaintenanceScreen,
  RouteProgressBar,
  SiteFooter,
  SiteHeader,
} from "@/components/layout";
import { FloatingFestUtilities } from "@/components/layout/FloatingFestUtilities";
import { ToastProvider } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { NIGHT_PALETTE } from "@/lib/contrast";
import { getFeatureFlags } from "@/lib/flags";
import { computePrizePoolSummary } from "@/lib/prizes";
import { loadPublicEvents, loadPublishedAnnouncements } from "@/lib/public-data";
import "@/styles/globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: "variable",
  axes: ["wdth"],
  variable: "--font-bricolage",
  display: "optional",
  preload: true,
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "optional",
  preload: true,
});

const kaushan = Kaushan_Script({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-kaushan",
  display: "optional",
  preload: false,
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-jetbrains",
  display: "optional",
  preload: false,
});

const notoTamil = Noto_Sans_Tamil({
  subsets: ["tamil"],
  weight: ["400", "600", "700"],
  variable: "--font-tamil",
  display: "optional",
  preload: false,
});

const brandItalic = Playfair_Display({
  subsets: ["latin"],
  weight: ["700", "800"],
  style: ["italic"],
  variable: "--font-brand-italic",
  display: "swap",
  preload: false,
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: NIGHT_PALETTE.night,
  colorScheme: "dark",
};

const defaultTitle = `${siteConfig.name} — ${siteConfig.descriptor}`;
const defaultDescription = `${siteConfig.college} · ${siteConfig.presentedBy} presents ${siteConfig.name} — ${siteConfig.subtitle} on ${siteConfig.dates.display}. ${siteConfig.tagline}.`;

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.urls.site),
  title: {
    default: defaultTitle,
    template: `%s | ${siteConfig.name}`,
  },
  description: defaultDescription,
  alternates: {
    canonical: "/",
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: siteConfig.name,
    title: defaultTitle,
    description: defaultDescription,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const flags = getFeatureFlags();
  const [publicEvents, announcements] = await Promise.all([
    loadPublicEvents().catch(() => []),
    loadPublishedAnnouncements().catch(() => []),
  ]);
  const prizeSummary = computePrizePoolSummary(publicEvents);

  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${jakarta.variable} ${kaushan.variable} ${jetbrains.variable} ${notoTamil.variable} ${brandItalic.variable}`}
    >
      <head>
        <style nonce={nonce}>{`html,body{background-color:${NIGHT_PALETTE.night};color:${NIGHT_PALETTE.ivory};}`}</style>
      </head>
      <body className="min-h-screen bg-[var(--bg)] text-[var(--text)] antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <ToastProvider>
          <Suspense fallback={null}>
            <RouteProgressBar />
          </Suspense>
          {flags.maintenanceMode ? (
            <div id="main-content" tabIndex={-1} className="outline-none">
              <MaintenanceScreen />
            </div>
          ) : (
            <>
              <SiteHeader
                enableRegistration={flags.newRegistration}
                prizeBannerText={prizeSummary.displayLabel}
                eventCount={publicEvents.length || 22}
                announcements={announcements}
              />
              <div id="main-content" tabIndex={-1} className="outline-none">
                {children}
              </div>
              <SiteFooter enableRegistration={flags.newRegistration} />
              <FloatingFestUtilities
                enableRegistration={flags.newRegistration}
                events={publicEvents}
              />
            </>
          )}
        </ToastProvider>
        {process.env.VERCEL === "1" ? <Analytics /> : null}
      </body>
    </html>
  );
}
