-- TRACES '27 — P1 Foundation Schema Migration (Idempotent, preserves existing P0 rows)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Better Auth Two-Factor (TOTP MFA for Admin)
ALTER TABLE "user"
  ADD COLUMN IF NOT EXISTS two_factor_enabled boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS two_factor (
  id text PRIMARY KEY,
  secret text NOT NULL,
  backup_codes text NOT NULL,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  verified boolean DEFAULT false,
  failed_verification_count integer DEFAULT 0,
  locked_until timestamptz
);
CREATE INDEX IF NOT EXISTS two_factor_user_idx ON two_factor (user_id);

-- 2. Colleges & Aliases
ALTER TABLE colleges
  ADD COLUMN IF NOT EXISTS canonical_name text,
  ADD COLUMN IF NOT EXISTS logo_url text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'approved';

UPDATE colleges
SET canonical_name = name
WHERE canonical_name IS NULL;

DROP INDEX IF EXISTS colleges_canonical_name_uidx;
CREATE UNIQUE INDEX IF NOT EXISTS colleges_canonical_name_uidx
  ON colleges (canonical_name);

CREATE TABLE IF NOT EXISTS college_aliases (
  id serial PRIMARY KEY,
  college_id integer NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
  alias text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Venues
ALTER TABLE venues
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS location_note text,
  ADD COLUMN IF NOT EXISTS photo_url text,
  ADD COLUMN IF NOT EXISTS map_x double precision,
  ADD COLUMN IF NOT EXISTS map_y double precision;

UPDATE venues
SET slug = lower(regexp_replace(name, '[^a-zA-Z0-9]+', '-', 'g'))
WHERE slug IS NULL;

DROP INDEX IF EXISTS venues_slug_uidx;
CREATE UNIQUE INDEX IF NOT EXISTS venues_slug_uidx
  ON venues (slug);

-- 4. Events
ALTER TABLE events
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS starts_at timestamptz,
  ADD COLUMN IF NOT EXISTS ends_at timestamptz,
  ADD COLUMN IF NOT EXISTS venue_id integer REFERENCES venues(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS max_participants integer,
  ADD COLUMN IF NOT EXISTS registration_open boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS coordinator_name text,
  ADD COLUMN IF NOT EXISTS coordinator_contact text;

UPDATE events
SET id = gen_random_uuid()
WHERE id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS events_id_uidx ON events (id);

UPDATE events
SET
  starts_at = COALESCE(starts_at, NULLIF(start_iso, '')::timestamptz),
  ends_at = COALESCE(ends_at, NULLIF(end_iso, '')::timestamptz)
WHERE (starts_at IS NULL AND start_iso ~ '^\d{4}-\d{2}-\d{2}')
   OR (ends_at IS NULL AND end_iso ~ '^\d{4}-\d{2}-\d{2}');

-- 5. Participants (L2 grandfathering + L3 public_id + L4 dob + nullable email)
DO $$
DECLARE
  entitlement_newly_added boolean;
BEGIN
  SELECT NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'participants'
      AND column_name = 'entitlement'
  ) INTO entitlement_newly_added;

  ALTER TABLE participants
    ADD COLUMN IF NOT EXISTS public_id text,
    ADD COLUMN IF NOT EXISTS dob date,
    ADD COLUMN IF NOT EXISTS entitlement text NOT NULL DEFAULT 'tiered',
    ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'web',
    ADD COLUMN IF NOT EXISTS consent_version text,
    ADD COLUMN IF NOT EXISTS consent_at timestamptz;

  -- Preserve pre-P1 payers under legacy "all_events" wording (L2)
  IF entitlement_newly_added THEN
    UPDATE participants
    SET entitlement = 'all_events'
    WHERE entitlement = 'tiered';
  END IF;
END $$;

ALTER TABLE participants ALTER COLUMN email DROP NOT NULL;
DROP INDEX IF EXISTS participants_email_unique_idx;
CREATE UNIQUE INDEX IF NOT EXISTS participants_email_partial_uidx
  ON participants (lower(email))
  WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS participants_email_idx ON participants (email);
DROP INDEX IF EXISTS participants_public_id_idx;
CREATE UNIQUE INDEX IF NOT EXISTS participants_public_id_idx
  ON participants (public_id);
CREATE INDEX IF NOT EXISTS participants_phone_dob_idx ON participants (phone, dob);

-- 6. Event-level Registrations (UNIQUE per participant + event)
CREATE TABLE IF NOT EXISTS event_registrations (
  id serial PRIMARY KEY,
  registration_id integer REFERENCES registrations(id) ON DELETE SET NULL,
  participant_id integer NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  event_slug text NOT NULL REFERENCES events(slug) ON DELETE CASCADE,
  team_id integer REFERENCES teams(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'registered',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS event_registrations_participant_event_uidx
  ON event_registrations (participant_id, event_slug);
CREATE INDEX IF NOT EXISTS event_registrations_event_idx
  ON event_registrations (event_slug);

-- 7. Orders & Idempotent Payments
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  amount_paise integer NOT NULL,
  currency text NOT NULL DEFAULT 'INR',
  gateway text NOT NULL DEFAULT 'razorpay',
  gateway_order_id text,
  status text NOT NULL DEFAULT 'created',
  expires_at timestamptz NOT NULL,
  draft_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  participant_id integer REFERENCES participants(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
DROP INDEX IF EXISTS orders_gateway_order_uidx;
CREATE UNIQUE INDEX IF NOT EXISTS orders_gateway_order_uidx
  ON orders (gateway_order_id);
CREATE INDEX IF NOT EXISTS orders_status_expires_idx ON orders (status, expires_at);

ALTER TABLE payments
  ADD COLUMN IF NOT EXISTS order_id uuid REFERENCES orders(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS amount_paise integer NOT NULL DEFAULT 53100,
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS gateway_payment_id text,
  ADD COLUMN IF NOT EXISTS gateway_event_id text;

UPDATE payments
SET amount_paise = amount_inr * 100
WHERE amount_inr IS NOT NULL
  AND amount_paise = 53100
  AND amount_inr <> 531;

DROP INDEX IF EXISTS payments_gateway_payment_uidx;
DROP INDEX IF EXISTS payments_gateway_event_uidx;
CREATE UNIQUE INDEX IF NOT EXISTS payments_gateway_payment_uidx
  ON payments (gateway_payment_id);
CREATE UNIQUE INDEX IF NOT EXISTS payments_gateway_event_uidx
  ON payments (gateway_event_id);

-- 8. Results, Points Config & Append-Only Points Ledger
ALTER TABLE results
  ADD COLUMN IF NOT EXISTS college_id integer REFERENCES colleges(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS points_config (
  position integer PRIMARY KEY,
  label text NOT NULL,
  points integer NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS points_ledger (
  id serial PRIMARY KEY,
  result_id integer REFERENCES results(id) ON DELETE RESTRICT,
  college_id integer NOT NULL REFERENCES colleges(id) ON DELETE RESTRICT,
  event_slug text NOT NULL REFERENCES events(slug) ON DELETE RESTRICT,
  points_delta integer NOT NULL,
  reason text NOT NULL,
  reverses_ledger_id integer REFERENCES points_ledger(id) ON DELETE RESTRICT,
  awarded_by_user_id text REFERENCES "user"(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS points_ledger_college_idx
  ON points_ledger (college_id, event_slug);

CREATE OR REPLACE FUNCTION public.prevent_points_ledger_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'points_ledger is append-only; insert a reversing entry instead';
END;
$$;

DROP TRIGGER IF EXISTS trg_points_ledger_append_only ON points_ledger;
CREATE TRIGGER trg_points_ledger_append_only
  BEFORE UPDATE OR DELETE ON points_ledger
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_points_ledger_mutation();

-- 9. Team Profiles, Admin Users, Audit Log, Consent Log, Lookup Attempts, Rate Limits
CREATE TABLE IF NOT EXISTS team_profiles (
  id serial PRIMARY KEY,
  name text NOT NULL,
  designation text NOT NULL,
  department text,
  photo_url text,
  display_order integer NOT NULL DEFAULT 0,
  section text NOT NULL DEFAULT 'student',
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS team_profiles_section_order_idx
  ON team_profiles (section, display_order);

CREATE TABLE IF NOT EXISTS admin_users (
  user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  role text NOT NULL,
  assigned_category_slug text REFERENCES categories(slug) ON DELETE SET NULL,
  assigned_event_slug text REFERENCES events(slug) ON DELETE SET NULL,
  active boolean NOT NULL DEFAULT true,
  mfa_enforced boolean NOT NULL DEFAULT true,
  granted_by_user_id text REFERENCES "user"(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_users_role_active_idx
  ON admin_users (role, active);

CREATE TABLE IF NOT EXISTS audit_log (
  id serial PRIMARY KEY,
  actor_user_id text REFERENCES "user"(id) ON DELETE SET NULL,
  actor_email text,
  action text NOT NULL,
  entity text NOT NULL,
  entity_id text,
  before_json jsonb,
  after_json jsonb,
  ip_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_log_entity_created_idx
  ON audit_log (entity, created_at);

CREATE TABLE IF NOT EXISTS consent_log (
  id serial PRIMARY KEY,
  participant_id integer NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  consent_version text NOT NULL,
  accepted_at timestamptz NOT NULL DEFAULT now(),
  ip_hash text
);
CREATE INDEX IF NOT EXISTS consent_log_participant_idx
  ON consent_log (participant_id);

CREATE TABLE IF NOT EXISTS lookup_attempts (
  id serial PRIMARY KEY,
  public_id text NOT NULL,
  ip_hash text NOT NULL,
  success boolean NOT NULL,
  attempted_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lookup_attempts_id_time_idx
  ON lookup_attempts (public_id, attempted_at);

CREATE TABLE IF NOT EXISTS rate_limit_buckets (
  bucket_key text PRIMARY KEY,
  window_start timestamptz NOT NULL DEFAULT now(),
  hit_count integer NOT NULL DEFAULT 1,
  locked_until timestamptz
);
