-- TRACES '27 — Phase 1 Additive Migration: Digital Participant ID Card (TR27-XXXXXX),
-- Private QR Verification Tokens, Verification Scan Log, Admin Audit Log & Sliding Rate Limits.
-- Strictly additive & idempotent. Preserves all existing participants, legacy IDs, registrations & payments.

-- 1. Extensions (pgcrypto + pg_trgm for trigram participant search)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 2. Immutable TR27 ID Registry (never delete or mutate issued IDs)
CREATE TABLE IF NOT EXISTS public.traces_id_registry (
  id text PRIMARY KEY,
  issued_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.prevent_traces_id_registry_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'traces_id_registry is append-only; rows cannot be updated or deleted';
END;
$$;

DROP TRIGGER IF EXISTS trg_traces_id_registry_immutable ON public.traces_id_registry;
CREATE TRIGGER trg_traces_id_registry_immutable
  BEFORE UPDATE OR DELETE ON public.traces_id_registry
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_traces_id_registry_mutation();

-- 3. Unbiased CSPRNG TR27-XXXXXX ID Issuer & QR Token Secret Generator (resolves pgcrypto schema dynamically)
DO $$
DECLARE
  pgcrypto_ns text;
BEGIN
  SELECT n.nspname INTO pgcrypto_ns
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE p.proname = 'gen_random_bytes'
  ORDER BY (n.nspname = 'public') DESC
  LIMIT 1;

  IF pgcrypto_ns IS NULL THEN
    RAISE EXCEPTION 'pgcrypto gen_random_bytes() not found';
  END IF;

  EXECUTE format($fmt$
    CREATE OR REPLACE FUNCTION public.issue_traces_id()
    RETURNS text
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path = pg_catalog, public, %I
    AS $fn$
    DECLARE
      attempt integer := 0;
      b bytea;
      n bigint;
      candidate text;
    BEGIN
      LOOP
        attempt := attempt + 1;
        IF attempt > 25 THEN
          RAISE EXCEPTION 'Failed to issue unique TR27 ID after 25 attempts';
        END IF;

        b := %I.gen_random_bytes(4);
        n := (get_byte(b, 0)::bigint << 24)
           | (get_byte(b, 1)::bigint << 16)
           | (get_byte(b, 2)::bigint << 8)
           |  get_byte(b, 3)::bigint;

        -- 4294800000 = 900000 * 4772: discard tail values to eliminate modulo bias
        IF n >= 4294800000 THEN
          CONTINUE;
        END IF;

        candidate := 'TR27-' || (100000 + (n %% 900000))::text;

        INSERT INTO public.traces_id_registry (id)
        VALUES (candidate)
        ON CONFLICT (id) DO NOTHING;

        IF FOUND THEN
          RETURN candidate;
        END IF;
      END LOOP;
    END;
    $fn$;
  $fmt$, pgcrypto_ns, pgcrypto_ns);

  EXECUTE format($fmt$
    CREATE OR REPLACE FUNCTION public.generate_qr_token_secret()
    RETURNS text
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path = pg_catalog, public, %I
    AS $fn$
    DECLARE
      raw_b64 text;
    BEGIN
      raw_b64 := encode(%I.gen_random_bytes(24), 'base64');
      RETURN replace(replace(rtrim(raw_b64, '='), '+', '-'), '/', '_');
    END;
    $fn$;
  $fmt$, pgcrypto_ns, pgcrypto_ns);
END $$;

REVOKE ALL ON FUNCTION public.issue_traces_id() FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.issue_traces_id() FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.issue_traces_id() FROM authenticated';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'traces_app') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.issue_traces_id() FROM traces_app';
  END IF;
END $$;

-- 4. Additive columns on participants (preserve participant_code & public_id untouched)
ALTER TABLE public.participants
  ADD COLUMN IF NOT EXISTS traces_id text,
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS deactivated_at timestamptz,
  ADD COLUMN IF NOT EXISTS deactivation_reason text,
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'unverified',
  ADD COLUMN IF NOT EXISTS register_number text,
  ADD COLUMN IF NOT EXISTS photo_path text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_participants_verification_status'
  ) THEN
    ALTER TABLE public.participants
      ADD CONSTRAINT chk_participants_verification_status
      CHECK (verification_status IN ('unverified', 'verified'));
  END IF;
END $$;

-- 5. Triggers for traces_id issuance (BEFORE INSERT) and immutability (BEFORE UPDATE)
CREATE OR REPLACE FUNCTION public.trg_participants_assign_traces_id()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF NEW.traces_id IS NULL THEN
    NEW.traces_id := public.issue_traces_id();
  ELSE
    INSERT INTO public.traces_id_registry (id)
    VALUES (NEW.traces_id)
    ON CONFLICT (id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_participants_assign_traces_id ON public.participants;
CREATE TRIGGER trg_participants_assign_traces_id
  BEFORE INSERT ON public.participants
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_participants_assign_traces_id();

CREATE OR REPLACE FUNCTION public.trg_participants_immutable_traces_id()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.traces_id IS NOT NULL AND NEW.traces_id IS DISTINCT FROM OLD.traces_id THEN
    RAISE EXCEPTION 'participants.traces_id is immutable once assigned';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_participants_immutable_traces_id ON public.participants;
CREATE TRIGGER trg_participants_immutable_traces_id
  BEFORE UPDATE ON public.participants
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_participants_immutable_traces_id();

-- 6. Backfill existing participants safely in batches, verify invariants, then lock NOT NULL + UNIQUE + CHECK
DO $$
DECLARE
  updated_cnt integer;
BEGIN
  LOOP
    WITH batch AS (
      SELECT id
      FROM public.participants
      WHERE traces_id IS NULL
      ORDER BY id
      LIMIT 100
    )
    UPDATE public.participants p
    SET traces_id = public.issue_traces_id()
    FROM batch
    WHERE p.id = batch.id;

    GET DIAGNOSTICS updated_cnt = ROW_COUNT;
    EXIT WHEN updated_cnt = 0;
  END LOOP;
END $$;

DO $$
DECLARE
  null_cnt integer;
  dup_cnt integer;
  part_cnt integer;
  reg_cnt integer;
BEGIN
  SELECT count(*)::int INTO null_cnt FROM public.participants WHERE traces_id IS NULL;
  IF null_cnt <> 0 THEN
    RAISE EXCEPTION 'traces_id backfill verification failed: % NULL rows remain', null_cnt;
  END IF;

  SELECT count(*)::int INTO dup_cnt
  FROM (SELECT traces_id FROM public.participants GROUP BY traces_id HAVING count(*) > 1) d;
  IF dup_cnt <> 0 THEN
    RAISE EXCEPTION 'traces_id backfill verification failed: % duplicate IDs found', dup_cnt;
  END IF;

  SELECT count(*)::int INTO part_cnt FROM public.participants;
  SELECT count(*)::int INTO reg_cnt FROM public.traces_id_registry;
  IF reg_cnt < part_cnt THEN
    RAISE EXCEPTION 'traces_id_registry count (%) < participants count (%)', reg_cnt, part_cnt;
  END IF;
END $$;

ALTER TABLE public.participants
  ALTER COLUMN traces_id SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS participants_traces_id_uidx
  ON public.participants (traces_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_participants_traces_id_format'
  ) THEN
    ALTER TABLE public.participants
      ADD CONSTRAINT chk_participants_traces_id_format
      CHECK (traces_id ~ '^TR27-[1-9][0-9]{5}$');
  END IF;
END $$;

-- 7. Private Participant QR Verification Tokens (server-only, 24 random bytes base64url)
CREATE TABLE IF NOT EXISTS public.participant_qr_tokens (
  id serial PRIMARY KEY,
  participant_id integer NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS participant_qr_tokens_active_uidx
  ON public.participant_qr_tokens (participant_id)
  WHERE revoked_at IS NULL;

REVOKE ALL ON FUNCTION public.generate_qr_token_secret() FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.generate_qr_token_secret() FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.generate_qr_token_secret() FROM authenticated';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'traces_app') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.generate_qr_token_secret() FROM traces_app';
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.trg_participants_issue_qr_token()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  INSERT INTO public.participant_qr_tokens (participant_id, token)
  VALUES (NEW.id, public.generate_qr_token_secret())
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_participants_issue_qr_token ON public.participants;
CREATE TRIGGER trg_participants_issue_qr_token
  AFTER INSERT ON public.participants
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_participants_issue_qr_token();

-- Backfill QR tokens for any existing participant lacking an active token
INSERT INTO public.participant_qr_tokens (participant_id, token)
SELECT p.id, public.generate_qr_token_secret()
FROM public.participants p
WHERE NOT EXISTS (
  SELECT 1 FROM public.participant_qr_tokens t
  WHERE t.participant_id = p.id
    AND t.revoked_at IS NULL
)
ON CONFLICT DO NOTHING;

-- 8. Extend admin_users (preserve existing columns/rows; support 'staff' + is_active alias)
ALTER TABLE public.admin_users
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

UPDATE public.admin_users
SET is_active = active
WHERE is_active IS DISTINCT FROM active;

CREATE OR REPLACE FUNCTION public.trg_sync_admin_users_active()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.is_active IS DISTINCT FROM NEW.active THEN
      IF NEW.is_active = false OR NEW.active = false THEN
        NEW.active := false;
        NEW.is_active := false;
      END IF;
    END IF;
  ELSE
    IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      NEW.active := NEW.is_active;
    ELSIF NEW.active IS DISTINCT FROM OLD.active THEN
      NEW.is_active := NEW.active;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_admin_users_active ON public.admin_users;
CREATE TRIGGER trg_sync_admin_users_active
  BEFORE INSERT OR UPDATE ON public.admin_users
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_sync_admin_users_active();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_admin_users_role'
  ) THEN
    ALTER TABLE public.admin_users
      ADD CONSTRAINT chk_admin_users_role
      CHECK (
        role IN (
          'super_admin',
          'staff',
          'coordinator',
          'registration_staff',
          'judge',
          'festival_admin',
          'event_coordinator',
          'registration_desk'
        )
      )
      NOT VALID;
  END IF;
END $$;

-- Update RLS admin helper so 'staff' role is authorized cleanly alongside existing roles
CREATE OR REPLACE FUNCTION public.traces_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT public.traces_app_role() IN (
    'super_admin',
    'staff',
    'coordinator',
    'registration_staff',
    'judge',
    'festival_admin',
    'event_coordinator',
    'registration_desk'
  );
$$;

-- 9. QR Verification Scan Log (strictly verification, NEVER modifies attendance)
CREATE TABLE IF NOT EXISTS public.qr_scan_log (
  id serial PRIMARY KEY,
  participant_id integer REFERENCES public.participants(id) ON DELETE SET NULL,
  token_fingerprint text,
  traces_id_snapshot text,
  participant_name_snapshot text,
  result text NOT NULL CHECK (
    result IN (
      'VALID',
      'INACTIVE',
      'PAYMENT_PENDING',
      'REVOKED',
      'NOT_FOUND',
      'INVALID_FORMAT',
      'DUPLICATE_RECENT'
    )
  ),
  source text NOT NULL CHECK (source IN ('camera', 'manual')),
  admin_user_id text REFERENCES public."user"(id) ON DELETE SET NULL,
  admin_email_snapshot text,
  scanned_at timestamptz NOT NULL DEFAULT now()
);

-- 10. Structured Admin Audit Log (alongside existing audit_log for backward compatibility)
CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id serial PRIMARY KEY,
  actor_user_id text REFERENCES public."user"(id) ON DELETE SET NULL,
  actor_email text,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text,
  before jsonb,
  after jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 11. Persistent Rate Limits Table + Atomic Sliding Window Function (no external service required)
CREATE TABLE IF NOT EXISTS public.rate_limits (
  key text PRIMARY KEY,
  window_start timestamptz NOT NULL DEFAULT now(),
  count integer NOT NULL DEFAULT 1
);

CREATE OR REPLACE FUNCTION public.consume_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
RETURNS TABLE (allowed boolean, remaining integer, current_count integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_now timestamptz := now();
  v_cutoff timestamptz := v_now - make_interval(secs => GREATEST(1, p_window_seconds));
  v_count integer;
BEGIN
  INSERT INTO public.rate_limits (key, window_start, count)
  VALUES (p_key, v_now, 1)
  ON CONFLICT (key) DO UPDATE
  SET
    count = CASE
      WHEN public.rate_limits.window_start < v_cutoff THEN 1
      ELSE public.rate_limits.count + 1
    END,
    window_start = CASE
      WHEN public.rate_limits.window_start < v_cutoff THEN v_now
      ELSE public.rate_limits.window_start
    END
  RETURNING public.rate_limits.count INTO v_count;

  allowed := v_count <= p_limit;
  remaining := GREATEST(0, p_limit - v_count);
  current_count := v_count;
  RETURN NEXT;
END;
$$;

-- 12. Performance & Search Indexes (Phase 1.12)
CREATE INDEX IF NOT EXISTS participants_full_name_trgm_idx
  ON public.participants USING gin (lower(full_name) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS participants_college_name_idx
  ON public.participants (college_name);
CREATE INDEX IF NOT EXISTS participants_department_idx
  ON public.participants (department);
CREATE INDEX IF NOT EXISTS event_registrations_participant_id_idx
  ON public.event_registrations (participant_id);
CREATE INDEX IF NOT EXISTS event_registrations_event_id_idx
  ON public.event_registrations (event_id);
CREATE INDEX IF NOT EXISTS qr_scan_log_scanned_at_idx
  ON public.qr_scan_log (scanned_at DESC);
CREATE INDEX IF NOT EXISTS qr_scan_log_participant_id_idx
  ON public.qr_scan_log (participant_id);
CREATE INDEX IF NOT EXISTS admin_audit_log_created_at_idx
  ON public.admin_audit_log (created_at DESC);
CREATE INDEX IF NOT EXISTS admin_users_email_idx
  ON public.admin_users (email);

-- 13. Enable & FORCE RLS on ALL new tables (deny-by-default for anon/authenticated)
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'traces_id_registry',
    'participant_qr_tokens',
    'qr_scan_log',
    'admin_audit_log',
    'rate_limits'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', tbl);
  END LOOP;
END $$;

DROP POLICY IF EXISTS p1_registry_select ON public.traces_id_registry;
CREATE POLICY p1_registry_select ON public.traces_id_registry
  FOR SELECT
  USING (public.traces_is_super_admin() OR public.traces_app_role() = 'system_worker');

DROP POLICY IF EXISTS p1_registry_insert ON public.traces_id_registry;
CREATE POLICY p1_registry_insert ON public.traces_id_registry
  FOR INSERT
  WITH CHECK (public.traces_is_super_admin() OR public.traces_app_role() = 'system_worker');

DROP POLICY IF EXISTS p1_qr_tokens_server ON public.participant_qr_tokens;
CREATE POLICY p1_qr_tokens_server ON public.participant_qr_tokens
  FOR ALL
  USING (public.traces_is_admin() OR public.traces_app_role() = 'system_worker')
  WITH CHECK (public.traces_is_admin() OR public.traces_app_role() = 'system_worker');

DROP POLICY IF EXISTS p1_qr_scan_log_select ON public.qr_scan_log;
CREATE POLICY p1_qr_scan_log_select ON public.qr_scan_log
  FOR SELECT
  USING (public.traces_is_admin() OR public.traces_app_role() = 'system_worker');

DROP POLICY IF EXISTS p1_qr_scan_log_insert ON public.qr_scan_log;
CREATE POLICY p1_qr_scan_log_insert ON public.qr_scan_log
  FOR INSERT
  WITH CHECK (public.traces_is_admin() OR public.traces_app_role() = 'system_worker');

DROP POLICY IF EXISTS p1_admin_audit_log_select ON public.admin_audit_log;
CREATE POLICY p1_admin_audit_log_select ON public.admin_audit_log
  FOR SELECT
  USING (public.traces_is_admin());

DROP POLICY IF EXISTS p1_admin_audit_log_insert ON public.admin_audit_log;
CREATE POLICY p1_admin_audit_log_insert ON public.admin_audit_log
  FOR INSERT
  WITH CHECK (public.traces_is_admin() OR public.traces_app_role() = 'system_worker');

DROP POLICY IF EXISTS p1_rate_limits_server ON public.rate_limits;
CREATE POLICY p1_rate_limits_server ON public.rate_limits
  FOR ALL
  USING (public.traces_is_admin() OR public.traces_app_role() = 'system_worker')
  WITH CHECK (public.traces_is_admin() OR public.traces_app_role() = 'system_worker');

-- Grant table & sequence privileges to non-BYPASSRLS role traces_app
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO traces_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO traces_app;
