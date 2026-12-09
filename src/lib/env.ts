import { z } from "zod";

const booleanFlag = z
  .enum(["true", "false"])
  .optional()
  .transform((val) => val === "true");

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_REGISTRATION_URL: z
    .string()
    .url()
    .default("https://forms.gle/A482mAVn6yXdbnBt6"),
  NEXT_PUBLIC_RULEBOOK_URL: z
    .string()
    .url()
    .default("http://localhost:3000/events"),

  ENABLE_REGISTRATION: booleanFlag,
  ENABLE_PAYMENTS: booleanFlag,
  ENABLE_LIVE_MODE: z.enum(["auto", "true", "false"]).default("auto"),
  ENABLE_RESULTS: booleanFlag,
  ENABLE_CERTIFICATES: booleanFlag,
  ENABLE_MY_TRACE: z
    .enum(["true", "false"])
    .optional()
    .transform((val) => (val === undefined ? true : val === "true")),
  ENABLE_I18N_TA: booleanFlag,
  ENABLE_NIGHT_THEME: booleanFlag,
  ENABLE_PWA: booleanFlag,
  MAINTENANCE_MODE: booleanFlag,
  NEXT_PUBLIC_ENABLE_DESIGN_SYSTEM: booleanFlag,

  NEXT_PUBLIC_SUPABASE_URL: z.string().optional().default(""),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional().default(""),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(""),
  PASS_SIGNING_SECRET: z.string().optional().default(""),
  TURNSTILE_SITE_KEY: z.string().optional().default(""),
  TURNSTILE_SECRET_KEY: z.string().optional().default(""),
  UPSTASH_REDIS_REST_URL: z.string().optional().default(""),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional().default(""),
  DATABASE_URL: z.string().optional().default(""),
  BLOB_READ_WRITE_TOKEN: z.string().optional().default(""),
  BETTER_AUTH_SECRET: z.string().optional().default(""),
  BETTER_AUTH_URL: z.string().optional().default(""),
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = envSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
    NEXT_PUBLIC_REGISTRATION_URL: process.env.NEXT_PUBLIC_REGISTRATION_URL || undefined,
    NEXT_PUBLIC_RULEBOOK_URL: process.env.NEXT_PUBLIC_RULEBOOK_URL || undefined,
    ENABLE_REGISTRATION: process.env.ENABLE_REGISTRATION || undefined,
    ENABLE_PAYMENTS: process.env.ENABLE_PAYMENTS || undefined,
    ENABLE_LIVE_MODE: process.env.ENABLE_LIVE_MODE || undefined,
    ENABLE_RESULTS: process.env.ENABLE_RESULTS || undefined,
    ENABLE_CERTIFICATES: process.env.ENABLE_CERTIFICATES || undefined,
    ENABLE_MY_TRACE: process.env.ENABLE_MY_TRACE || undefined,
    ENABLE_I18N_TA: process.env.ENABLE_I18N_TA || undefined,
    ENABLE_NIGHT_THEME: process.env.ENABLE_NIGHT_THEME || undefined,
    ENABLE_PWA: process.env.ENABLE_PWA || undefined,
    MAINTENANCE_MODE: process.env.MAINTENANCE_MODE || undefined,
    NEXT_PUBLIC_ENABLE_DESIGN_SYSTEM: process.env.NEXT_PUBLIC_ENABLE_DESIGN_SYSTEM || undefined,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    PASS_SIGNING_SECRET: process.env.PASS_SIGNING_SECRET,
    TURNSTILE_SITE_KEY: process.env.TURNSTILE_SITE_KEY,
    TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
    UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
    DATABASE_URL: process.env.DATABASE_URL,
    BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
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
