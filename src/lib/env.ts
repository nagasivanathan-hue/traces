import { z } from "zod";

const booleanFlag = z
  .enum(["true", "false"])
  .optional()
  .transform((val) => val === "true");

const defaultTrueFlag = z
  .enum(["true", "false"])
  .optional()
  .transform((val) => (val === undefined ? true : val === "true"));

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_REGISTRATION_URL: z
    .string()
    .url()
    .default("https://goi.to/8jfcm75d"),
  NEXT_PUBLIC_QR_REGISTRATION_URL: z
    .string()
    .url()
    .default("https://goi.to/8jfcm75d"),
  NEXT_PUBLIC_RULEBOOK_URL: z.string().optional().default(""),

  // Pricing, Deadlines & ID Governance
  REGISTRATION_FEE: z.coerce.number().int().positive().default(531),
  ID_DIGITS: z.coerce.number().int().min(4).max(12).default(8),
  MAX_EVENTS_PER_PARTICIPANT: z.coerce.number().int().min(1).max(30).default(22),
  REGISTRATION_GLOBAL_DEADLINE_IST: z
    .string()
    .optional()
    .default("2027-01-15T23:59:59+05:30")
    .refine((v) => !Number.isNaN(Date.parse(v)), {
      message: "REGISTRATION_GLOBAL_DEADLINE_IST must be a valid ISO 8601 timestamp.",
    }),
  INDIVIDUAL_CLOSE_MODE: z
    .enum(["global_deadline", "event_start_minus_offset"])
    .default("global_deadline"),
  PRICING_CUTOVER_AT: z
    .string()
    .optional()
    .default("")
    .refine((v) => v === "" || !Number.isNaN(Date.parse(v)), {
      message: "PRICING_CUTOVER_AT must be a valid ISO 8601 timestamp when provided.",
    }),
  GST_INCLUSIVE: booleanFlag,
  DATA_RETENTION_DAYS: z.coerce.number().int().min(1).max(3650).default(90),

  // Feature Flags
  ENABLE_NEW_REGISTRATION: booleanFlag,
  ENABLE_REGISTRATION: booleanFlag, // legacy alias preserved during P1->P2 transition
  ENABLE_PAYMENTS_RAW: z
    .enum(["false", "test", "live", "true"])
    .optional()
    .default("false"),
  ENABLE_PAYMENTS: z
    .enum(["false", "test", "live", "true"])
    .optional()
    .default("false")
    .transform((v) => v !== "false"),
  PAYMENT_MODE: z.enum(["test", "live"]).default("test"),
  ENABLE_LIVE_MODE: z.enum(["auto", "true", "false"]).default("auto"),
  ENABLE_RESULTS: booleanFlag,
  ENABLE_CERTIFICATES: booleanFlag,
  ENABLE_MY_TRACE: defaultTrueFlag,
  ENABLE_I18N_TA: booleanFlag,
  ENABLE_NIGHT_THEME: booleanFlag,
  ENABLE_INTRO: booleanFlag,
  ENABLE_PWA: booleanFlag,
  MAINTENANCE_MODE: booleanFlag,
  REGISTRATION_DEADLINE_AT: z
    .string()
    .optional()
    .default("2027-01-15T23:59:59+05:30")
    .refine((v) => !Number.isNaN(Date.parse(v)), {
      message: "REGISTRATION_DEADLINE_AT must be a valid ISO 8601 timestamp.",
    }),
  PARTICIPANTS_SECTION_MIN: z.coerce.number().int().min(1).max(100).default(5),
  REGISTRATION_DEADLINE_OVERRIDE: z.enum(["auto", "open", "closed"]).default("auto"),
  BRAND_WORDMARK: z.enum(["poster", "lion"]).default("poster"),
  NEXT_PUBLIC_ENABLE_DESIGN_SYSTEM: booleanFlag,

  // Database & Optional Supabase Boundary (server secrets stay server-side)
  DATABASE_URL: z.string().optional().default(""),
  BLOB_READ_WRITE_TOKEN: z.string().optional().default(""),
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional().default(""),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional().default(""),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(""),

  // Auth, Allowlist, MFA & Security
  BETTER_AUTH_SECRET: z.string().optional().default(""),
  BETTER_AUTH_URL: z.string().optional().default(""),
  ADMIN_ALLOWLIST_EMAILS: z.string().optional().default(""),
  ADMIN_BOOTSTRAP_EMAIL: z.string().optional().default(""),
  ADMIN_REQUIRE_MFA: defaultTrueFlag,
  PASS_SIGNING_SECRET: z.string().optional().default(""),
  LOOKUP_COOKIE_SECRET: z.string().optional().default(""),
  IP_HASH_SALT: z.string().optional().default(""),

  // Payment Gateway (Razorpay)
  RAZORPAY_KEY_ID: z.string().optional().default(""),
  RAZORPAY_KEY_SECRET: z.string().optional().default(""),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(""),

  // Bot Protection & Rate Limiting
  TURNSTILE_SITE_KEY: z.string().optional().default(""),
  TURNSTILE_SECRET_KEY: z.string().optional().default(""),
  UPSTASH_REDIS_REST_URL: z.string().optional().default(""),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional().default(""),

  // Optional Help Desk LLM Phrasing Key (server-side only; deterministic fallback when unset)
  GEMINI_API_KEY: z.string().optional().default(""),
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = envSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
    NEXT_PUBLIC_REGISTRATION_URL: process.env.NEXT_PUBLIC_REGISTRATION_URL || undefined,
    NEXT_PUBLIC_QR_REGISTRATION_URL: process.env.NEXT_PUBLIC_QR_REGISTRATION_URL || undefined,
    NEXT_PUBLIC_RULEBOOK_URL: process.env.NEXT_PUBLIC_RULEBOOK_URL || undefined,
    REGISTRATION_FEE: process.env.REGISTRATION_FEE || undefined,
    ID_DIGITS: process.env.ID_DIGITS || undefined,
    MAX_EVENTS_PER_PARTICIPANT: process.env.MAX_EVENTS_PER_PARTICIPANT || undefined,
    REGISTRATION_GLOBAL_DEADLINE_IST: process.env.REGISTRATION_GLOBAL_DEADLINE_IST || undefined,
    INDIVIDUAL_CLOSE_MODE: process.env.INDIVIDUAL_CLOSE_MODE || undefined,
    PRICING_CUTOVER_AT: process.env.PRICING_CUTOVER_AT || undefined,
    GST_INCLUSIVE: process.env.GST_INCLUSIVE || undefined,
    DATA_RETENTION_DAYS: process.env.DATA_RETENTION_DAYS || undefined,
    ENABLE_NEW_REGISTRATION: process.env.ENABLE_NEW_REGISTRATION || undefined,
    ENABLE_REGISTRATION: process.env.ENABLE_REGISTRATION || undefined,
    ENABLE_PAYMENTS_RAW: process.env.ENABLE_PAYMENTS || undefined,
    ENABLE_PAYMENTS: process.env.ENABLE_PAYMENTS || undefined,
    PAYMENT_MODE: process.env.PAYMENT_MODE || undefined,
    ENABLE_LIVE_MODE: process.env.ENABLE_LIVE_MODE || undefined,
    ENABLE_RESULTS: process.env.ENABLE_RESULTS || undefined,
    ENABLE_CERTIFICATES: process.env.ENABLE_CERTIFICATES || undefined,
    ENABLE_MY_TRACE: process.env.ENABLE_MY_TRACE || undefined,
    ENABLE_I18N_TA: process.env.ENABLE_I18N_TA || undefined,
    ENABLE_NIGHT_THEME: process.env.ENABLE_NIGHT_THEME || undefined,
    ENABLE_INTRO: process.env.ENABLE_INTRO || undefined,
    ENABLE_PWA: process.env.ENABLE_PWA || undefined,
    MAINTENANCE_MODE: process.env.MAINTENANCE_MODE || undefined,
    REGISTRATION_DEADLINE_AT: process.env.REGISTRATION_DEADLINE_AT || undefined,
    PARTICIPANTS_SECTION_MIN: process.env.PARTICIPANTS_SECTION_MIN || undefined,
    REGISTRATION_DEADLINE_OVERRIDE: process.env.REGISTRATION_DEADLINE_OVERRIDE || undefined,
    BRAND_WORDMARK: process.env.BRAND_WORDMARK || undefined,
    NEXT_PUBLIC_ENABLE_DESIGN_SYSTEM: process.env.NEXT_PUBLIC_ENABLE_DESIGN_SYSTEM || undefined,
    DATABASE_URL: process.env.DATABASE_URL,
    BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
    ADMIN_ALLOWLIST_EMAILS: process.env.ADMIN_ALLOWLIST_EMAILS,
    ADMIN_BOOTSTRAP_EMAIL: process.env.ADMIN_BOOTSTRAP_EMAIL,
    ADMIN_REQUIRE_MFA: process.env.ADMIN_REQUIRE_MFA || undefined,
    PASS_SIGNING_SECRET: process.env.PASS_SIGNING_SECRET,
    LOOKUP_COOKIE_SECRET: process.env.LOOKUP_COOKIE_SECRET,
    IP_HASH_SALT: process.env.IP_HASH_SALT,
    RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID,
    RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET,
    RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET,
    TURNSTILE_SITE_KEY: process.env.TURNSTILE_SITE_KEY,
    TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
    UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  });

  if (!parsed.success) {
    throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function resetEnvCache(): void {
  cachedEnv = null;
}

export function getAllowlistedAdminEmails(): string[] {
  const raw = getEnv().ADMIN_ALLOWLIST_EMAILS;
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}
