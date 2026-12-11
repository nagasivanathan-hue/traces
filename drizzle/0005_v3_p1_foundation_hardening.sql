-- TRACES '27 — P1 Foundation Hardening Migration (v3.1, idempotent, zero data loss)

-- 1. Ensure event_registrations stores event_id REFERENCES events(id) + UNIQUE(participant_id, event_id)
ALTER TABLE public.event_registrations
  ADD COLUMN IF NOT EXISTS event_id uuid REFERENCES public.events(id) ON DELETE CASCADE;

UPDATE public.event_registrations er
SET event_id = e.id
FROM public.events e
WHERE er.event_slug = e.slug
  AND er.event_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS event_registrations_participant_event_id_uidx
  ON public.event_registrations (participant_id, event_id);

CREATE OR REPLACE FUNCTION public.sync_event_registration_event_id()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.event_id IS NULL AND NEW.event_slug IS NOT NULL THEN
    SELECT id INTO NEW.event_id
    FROM public.events
    WHERE slug = NEW.event_slug
    LIMIT 1;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_event_registration_event_id ON public.event_registrations;
CREATE TRIGGER trg_sync_event_registration_event_id
  BEFORE INSERT OR UPDATE ON public.event_registrations
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_event_registration_event_id();

-- 2. Add canonical status/entitlement/college CHECK constraints safely
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_event_registrations_status'
  ) THEN
    ALTER TABLE public.event_registrations
      ADD CONSTRAINT chk_event_registrations_status
      CHECK (status IN ('registered', 'checked_in', 'participated', 'completed', 'absent', 'disqualified'))
      NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_participants_entitlement'
  ) THEN
    ALTER TABLE public.participants
      ADD CONSTRAINT chk_participants_entitlement
      CHECK (entitlement IN ('tiered', 'all_events'))
      NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_colleges_status'
  ) THEN
    ALTER TABLE public.colleges
      ADD CONSTRAINT chk_colleges_status
      CHECK (status IN ('pending', 'approved'))
      NOT VALID;
  END IF;
END $$;

-- 3. Re-verify RLS enabled & forced on all public tables
DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', tbl);
  END LOOP;
END $$;
