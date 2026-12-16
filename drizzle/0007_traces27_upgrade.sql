-- TRACES’27 Upgrade — Strictly Additive & Idempotent Migration
-- Preserves all existing participants, legacy IDs, registrations, and payments.

-- 1. Events: prize columns & per-event registration closing override
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS prize_first integer,
  ADD COLUMN IF NOT EXISTS prize_second integer,
  ADD COLUMN IF NOT EXISTS prize_third integer,
  ADD COLUMN IF NOT EXISTS prize_notes text,
  ADD COLUMN IF NOT EXISTS registration_closes_at timestamptz;

-- 2. Colleges: active toggle for approved colleges combobox
ALTER TABLE public.colleges
  ADD COLUMN IF NOT EXISTS active boolean NOT NULL DEFAULT true;

-- 3. Event registrations: track chosen mode for hybrid events (individual | group)
ALTER TABLE public.event_registrations
  ADD COLUMN IF NOT EXISTS participation_mode text NOT NULL DEFAULT 'solo';

-- 4. Orders: idempotency key for double-click / refresh duplicate prevention
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS idempotency_key text;

CREATE UNIQUE INDEX IF NOT EXISTS orders_idempotency_key_uidx
  ON public.orders (idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- 5. Gender & TB/TG/TU Registration ID UNIQUE index + CHECK constraint ^T[BGU][0-9]{4}$
-- Legacy rows keep registration_id NULL and their existing public_id/traces_id/participant_code untouched.
ALTER TABLE public.participants
  ADD COLUMN IF NOT EXISTS registration_id text;

CREATE UNIQUE INDEX IF NOT EXISTS participants_registration_id_uidx
  ON public.participants (registration_id)
  WHERE registration_id IS NOT NULL;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_participants_public_id_t_prefix'
  ) THEN
    ALTER TABLE public.participants DROP CONSTRAINT chk_participants_public_id_t_prefix;
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_registrations_reg_code_t_prefix'
  ) THEN
    ALTER TABLE public.registrations DROP CONSTRAINT chk_registrations_reg_code_t_prefix;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_participants_gender_enum'
  ) THEN
    ALTER TABLE public.participants
      ADD CONSTRAINT chk_participants_gender_enum
      CHECK (gender IS NULL OR gender IN ('male', 'female', 'prefer_not_to_say'))
      NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_participants_registration_id_format'
  ) THEN
    ALTER TABLE public.participants
      ADD CONSTRAINT chk_participants_registration_id_format
      CHECK (registration_id ~ '^T[BGU][0-9]{4}$');
  END IF;
END $$;

-- 6. Club Representatives (exactly one representative per club)
CREATE TABLE IF NOT EXISTS public.club_representatives (
  id serial PRIMARY KEY,
  club text NOT NULL UNIQUE,
  name text NOT NULL DEFAULT 'To be announced',
  designation text NOT NULL DEFAULT 'Club Representative',
  photo_url text,
  display_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS club_representatives_order_idx
  ON public.club_representatives (display_order, club);

-- 7. Music & Dance Acknowledgements (private participant-gated PDF records)
CREATE TABLE IF NOT EXISTS public.acknowledgements (
  id serial PRIMARY KEY,
  participant_id integer REFERENCES public.participants(id) ON DELETE CASCADE,
  public_id text NOT NULL,
  category text NOT NULL CHECK (category IN ('music', 'dance')),
  storage_key text NOT NULL,
  original_filename text,
  mime_type text NOT NULL DEFAULT 'application/pdf',
  file_size_bytes integer,
  uploaded_by_user_id text REFERENCES public."user"(id) ON DELETE SET NULL,
  uploaded_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (public_id, category)
);

CREATE INDEX IF NOT EXISTS acknowledgements_participant_cat_idx
  ON public.acknowledgements (participant_id, category);

-- 8. Accommodation Configuration (single source of truth record)
CREATE TABLE IF NOT EXISTS public.accommodation_config (
  key text PRIMARY KEY DEFAULT 'default',
  coordinator_name text NOT NULL DEFAULT 'Nagasivanathan S N',
  phone_display text NOT NULL DEFAULT '+91 90032 14100',
  phone_e164 text NOT NULL DEFAULT '+919003214100',
  whatsapp_e164 text NOT NULL DEFAULT '919003214100',
  availability_status text,
  rooms_note text,
  fee_note text,
  checkin_timings text,
  rules_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  instructions_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 9. Enable & FORCE RLS on new tables
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'club_representatives',
    'acknowledgements',
    'accommodation_config'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', tbl);
  END LOOP;
END $$;

DROP POLICY IF EXISTS p7_club_reps_select ON public.club_representatives;
CREATE POLICY p7_club_reps_select ON public.club_representatives
  FOR SELECT
  USING (active = true OR public.traces_is_admin());

DROP POLICY IF EXISTS p7_club_reps_write ON public.club_representatives;
CREATE POLICY p7_club_reps_write ON public.club_representatives
  FOR ALL
  USING (public.traces_is_super_admin())
  WITH CHECK (public.traces_is_super_admin());

DROP POLICY IF EXISTS p7_acknowledgements_select ON public.acknowledgements;
CREATE POLICY p7_acknowledgements_select ON public.acknowledgements
  FOR SELECT
  USING (
    public.traces_is_admin()
    OR public.traces_app_role() = 'system_worker'
    OR (
      public.traces_app_role() = 'participant'
      AND public.traces_app_participant_id() IS NOT NULL
      AND participant_id = public.traces_app_participant_id()
    )
  );

DROP POLICY IF EXISTS p7_acknowledgements_write ON public.acknowledgements;
CREATE POLICY p7_acknowledgements_write ON public.acknowledgements
  FOR ALL
  USING (public.traces_is_admin() OR public.traces_app_role() = 'system_worker')
  WITH CHECK (public.traces_is_admin() OR public.traces_app_role() = 'system_worker');

DROP POLICY IF EXISTS p7_accommodation_select ON public.accommodation_config;
CREATE POLICY p7_accommodation_select ON public.accommodation_config
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS p7_accommodation_write ON public.accommodation_config;
CREATE POLICY p7_accommodation_write ON public.accommodation_config
  FOR ALL
  USING (public.traces_is_super_admin())
  WITH CHECK (public.traces_is_super_admin());

-- Grant privileges to non-BYPASSRLS role traces_app
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO traces_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO traces_app;
