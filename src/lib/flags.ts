import { getEnv } from "./env";

/** Fest live-mode window in IST (2027-01-23 06:00:00 through 2027-01-24 23:59:59 +05:30). */
export const LIVE_MODE_START_ISO = "2027-01-23T06:00:00+05:30";
export const LIVE_MODE_END_ISO = "2027-01-24T23:59:59+05:30";

export interface FeatureFlags {
  registration: boolean;
  newRegistration: boolean;
  payments: boolean;
  paymentMode: "test" | "live";
  liveMode: boolean;
  results: boolean;
  certificates: boolean;
  myTrace: boolean;
  i18nTamil: boolean;
  nightTheme: boolean;
  intro: boolean;
  pwa: boolean;
  maintenanceMode: boolean;
  brandWordmark: "poster" | "lion";
  designSystem: boolean;
  gstInclusive: boolean;
}

export function isLiveModeActive(
  mode: "auto" | "true" | "false",
  now: Date = new Date()
): boolean {
  if (mode === "true") return true;
  if (mode === "false") return false;
  const t = now.getTime();
  return t >= new Date(LIVE_MODE_START_ISO).getTime() && t <= new Date(LIVE_MODE_END_ISO).getTime();
}

export function getFeatureFlags(now: Date = new Date()): FeatureFlags {
  const env = getEnv();
  const regEnabled = Boolean(env.ENABLE_NEW_REGISTRATION || env.ENABLE_REGISTRATION);
  const paymentMode =
    env.ENABLE_PAYMENTS_RAW === "live"
      ? "live"
      : env.ENABLE_PAYMENTS_RAW === "test"
        ? "test"
        : env.PAYMENT_MODE;
  return {
    registration: regEnabled,
    newRegistration: regEnabled,
    payments: env.ENABLE_PAYMENTS,
    paymentMode,
    liveMode: isLiveModeActive(env.ENABLE_LIVE_MODE, now),
    results: env.ENABLE_RESULTS,
    certificates: env.ENABLE_CERTIFICATES,
    myTrace: env.ENABLE_MY_TRACE,
    i18nTamil: env.ENABLE_I18N_TA,
    nightTheme: env.ENABLE_NIGHT_THEME,
    intro: env.ENABLE_INTRO,
    pwa: env.ENABLE_PWA,
    maintenanceMode: env.MAINTENANCE_MODE,
    brandWordmark: env.BRAND_WORDMARK,
    designSystem: env.NODE_ENV !== "production" || env.NEXT_PUBLIC_ENABLE_DESIGN_SYSTEM,
    gstInclusive: env.GST_INCLUSIVE,
  };
}
