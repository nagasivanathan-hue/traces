-- P7 Migration: DPDP Act 2023 Retention Tracking & Self-Serve Deletion Queue

ALTER TABLE public.participants
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

CREATE TABLE IF NOT EXISTS public.deletion_requests (
  id serial PRIMARY KEY,
  participant_id integer REFERENCES public.participants(id) ON DELETE SET NULL,
  public_id text NOT NULL,
  reason text,
  status text NOT NULL DEFAULT 'pending', -- pending | approved | rejected | purged
  ip_hash text,
  requested_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  resolved_by_user_id text REFERENCES "user"(id) ON DELETE SET NULL,
  notes text
);

CREATE INDEX IF NOT EXISTS deletion_requests_status_idx
  ON public.deletion_requests (status, requested_at DESC);

CREATE INDEX IF NOT EXISTS deletion_requests_public_id_idx
  ON public.deletion_requests (public_id);

ALTER TABLE public.deletion_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deletion_requests FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS p7_select ON public.deletion_requests;
CREATE POLICY p7_select ON public.deletion_requests
  FOR SELECT
  USING (
    public.traces_is_super_admin()
    OR public.traces_app_role() = 'system_worker'
  );

DROP POLICY IF EXISTS p7_insert ON public.deletion_requests;
CREATE POLICY p7_insert ON public.deletion_requests
  FOR INSERT
  WITH CHECK (
    public.traces_is_super_admin()
    OR public.traces_app_role() = 'system_worker'
  );

DROP POLICY IF EXISTS p7_update ON public.deletion_requests;
CREATE POLICY p7_update ON public.deletion_requests
  FOR UPDATE
  USING (
    public.traces_is_super_admin()
    OR public.traces_app_role() = 'system_worker'
  )
  WITH CHECK (
    public.traces_is_super_admin()
    OR public.traces_app_role() = 'system_worker'
  );

GRANT SELECT, INSERT, UPDATE ON public.deletion_requests TO traces_app;
GRANT USAGE, SELECT ON SEQUENCE public.deletion_requests_id_seq TO traces_app;
