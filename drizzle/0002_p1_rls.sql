-- TRACES '27 — P1 Row Level Security Policies (Enforced on EVERY table via non-BYPASSRLS role traces_app)

-- 1. Restricted application role without BYPASSRLS
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'traces_app') THEN
    CREATE ROLE traces_app NOLOGIN NOBYPASSRLS;
  ELSE
    ALTER ROLE traces_app NOLOGIN NOBYPASSRLS;
  END IF;
  EXECUTE format('GRANT traces_app TO %I', current_user);
END $$;

GRANT USAGE ON SCHEMA public TO traces_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO traces_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO traces_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO traces_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO traces_app;

-- 2. Request-scoped GUC helpers (cleared automatically at transaction commit/rollback via SET LOCAL)
CREATE OR REPLACE FUNCTION public.traces_app_role()
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.role', true), '');
$$;

CREATE OR REPLACE FUNCTION public.traces_app_user_id()
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.user_id', true), '');
$$;

CREATE OR REPLACE FUNCTION public.traces_app_participant_id()
RETURNS integer
LANGUAGE sql
STABLE
AS $$
  SELECT CASE
    WHEN NULLIF(current_setting('app.participant_id', true), '') ~ '^\d+$'
    THEN NULLIF(current_setting('app.participant_id', true), '')::integer
    ELSE NULL
  END;
$$;

CREATE OR REPLACE FUNCTION public.traces_app_category()
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.category_slug', true), '');
$$;

CREATE OR REPLACE FUNCTION public.traces_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT public.traces_app_role() IN (
    'super_admin',
    'coordinator',
    'registration_staff',
    'judge',
    'festival_admin',
    'event_coordinator',
    'registration_desk'
  );
$$;

CREATE OR REPLACE FUNCTION public.traces_is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT public.traces_app_role() IN ('super_admin', 'festival_admin');
$$;

-- 3. Enable & FORCE RLS on EVERY table in public schema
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

-- 4. Catalog tables (Public read; Admin write)
DO $$
DECLARE
  cat_tbl text;
BEGIN
  FOREACH cat_tbl IN ARRAY ARRAY[
    'categories',
    'venues',
    'sponsors',
    'gallery',
    'faqs',
    'festival_settings',
    'points_config'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS p1_select ON public.%I', cat_tbl);
    EXECUTE format('CREATE POLICY p1_select ON public.%I FOR SELECT USING (true)', cat_tbl);

    EXECUTE format('DROP POLICY IF EXISTS p1_write ON public.%I', cat_tbl);
    EXECUTE format(
      'CREATE POLICY p1_write ON public.%I FOR ALL USING (public.traces_is_super_admin()) WITH CHECK (public.traces_is_super_admin())',
      cat_tbl
    );
  END LOOP;
END $$;

-- 5. Events & Schedules (Public read published; Coordinators scoped to category)
DROP POLICY IF EXISTS p1_select ON public.events;
CREATE POLICY p1_select ON public.events
  FOR SELECT
  USING (is_published = true OR public.traces_is_admin());

DROP POLICY IF EXISTS p1_insert ON public.events;
CREATE POLICY p1_insert ON public.events
  FOR INSERT
  WITH CHECK (public.traces_is_super_admin());

DROP POLICY IF EXISTS p1_update ON public.events;
CREATE POLICY p1_update ON public.events
  FOR UPDATE
  USING (
    public.traces_is_super_admin()
    OR (
      public.traces_app_role() IN ('coordinator', 'event_coordinator')
      AND public.traces_app_category() IS NOT NULL
      AND category_slug = public.traces_app_category()
    )
  )
  WITH CHECK (
    public.traces_is_super_admin()
    OR (
      public.traces_app_role() IN ('coordinator', 'event_coordinator')
      AND public.traces_app_category() IS NOT NULL
      AND category_slug = public.traces_app_category()
    )
  );

DROP POLICY IF EXISTS p1_delete ON public.events;
CREATE POLICY p1_delete ON public.events
  FOR DELETE
  USING (public.traces_is_super_admin());

DROP POLICY IF EXISTS p1_select ON public.schedules;
CREATE POLICY p1_select ON public.schedules
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS p1_insert ON public.schedules;
CREATE POLICY p1_insert ON public.schedules
  FOR INSERT
  WITH CHECK (public.traces_is_super_admin());

DROP POLICY IF EXISTS p1_update ON public.schedules;
CREATE POLICY p1_update ON public.schedules
  FOR UPDATE
  USING (
    public.traces_is_super_admin()
    OR (
      public.traces_app_role() IN ('coordinator', 'event_coordinator')
      AND public.traces_app_category() IS NOT NULL
      AND category_slug = public.traces_app_category()
    )
  )
  WITH CHECK (
    public.traces_is_super_admin()
    OR (
      public.traces_app_role() IN ('coordinator', 'event_coordinator')
      AND public.traces_app_category() IS NOT NULL
      AND category_slug = public.traces_app_category()
    )
  );

DROP POLICY IF EXISTS p1_delete ON public.schedules;
CREATE POLICY p1_delete ON public.schedules
  FOR DELETE
  USING (public.traces_is_super_admin());

-- 6. Colleges, Aliases, Announcements, Team Profiles
DROP POLICY IF EXISTS p1_select ON public.colleges;
CREATE POLICY p1_select ON public.colleges
  FOR SELECT
  USING (status = 'approved' OR public.traces_is_admin());

DROP POLICY IF EXISTS p1_write ON public.colleges;
CREATE POLICY p1_write ON public.colleges
  FOR ALL
  USING (public.traces_is_super_admin() OR public.traces_app_role() IN ('registration_staff', 'registration_desk'))
  WITH CHECK (public.traces_is_super_admin() OR public.traces_app_role() IN ('registration_staff', 'registration_desk'));

DROP POLICY IF EXISTS p1_admin ON public.college_aliases;
CREATE POLICY p1_admin ON public.college_aliases
  FOR ALL
  USING (public.traces_is_super_admin())
  WITH CHECK (public.traces_is_super_admin());

DROP POLICY IF EXISTS p1_select ON public.announcements;
CREATE POLICY p1_select ON public.announcements
  FOR SELECT
  USING (published = true OR public.traces_is_admin());

DROP POLICY IF EXISTS p1_write ON public.announcements;
CREATE POLICY p1_write ON public.announcements
  FOR ALL
  USING (public.traces_is_super_admin())
  WITH CHECK (public.traces_is_super_admin());

DROP POLICY IF EXISTS p1_select ON public.team_profiles;
CREATE POLICY p1_select ON public.team_profiles
  FOR SELECT
  USING (is_public = true OR public.traces_is_admin());

DROP POLICY IF EXISTS p1_write ON public.team_profiles;
CREATE POLICY p1_write ON public.team_profiles
  FOR ALL
  USING (public.traces_is_super_admin())
  WITH CHECK (public.traces_is_super_admin());

-- 7. Results & Append-Only Points Ledger
DROP POLICY IF EXISTS p1_select ON public.results;
CREATE POLICY p1_select ON public.results
  FOR SELECT
  USING (published = true OR public.traces_is_admin());

DROP POLICY IF EXISTS p1_insert ON public.results;
CREATE POLICY p1_insert ON public.results
  FOR INSERT
  WITH CHECK (
    public.traces_is_super_admin()
    OR (
      public.traces_app_role() IN ('judge', 'coordinator', 'event_coordinator')
      AND (
        public.traces_app_category() IS NULL
        OR EXISTS (
          SELECT 1 FROM public.events e
          WHERE e.slug = results.event_slug
            AND e.category_slug = public.traces_app_category()
        )
      )
    )
  );

DROP POLICY IF EXISTS p1_update ON public.results;
CREATE POLICY p1_update ON public.results
  FOR UPDATE
  USING (
    public.traces_is_super_admin()
    OR (
      public.traces_app_role() IN ('judge', 'coordinator', 'event_coordinator')
      AND published = false
      AND (
        public.traces_app_category() IS NULL
        OR EXISTS (
          SELECT 1 FROM public.events e
          WHERE e.slug = results.event_slug
            AND e.category_slug = public.traces_app_category()
        )
      )
    )
  )
  WITH CHECK (public.traces_is_super_admin() OR published = false);

DROP POLICY IF EXISTS p1_delete ON public.results;
CREATE POLICY p1_delete ON public.results
  FOR DELETE
  USING (public.traces_is_super_admin());

DROP POLICY IF EXISTS p1_select ON public.points_ledger;
CREATE POLICY p1_select ON public.points_ledger
  FOR SELECT
  USING (
    public.traces_is_admin()
    OR EXISTS (
      SELECT 1 FROM public.results r
      WHERE r.id = points_ledger.result_id
        AND r.published = true
    )
  );

DROP POLICY IF EXISTS p1_insert ON public.points_ledger;
CREATE POLICY p1_insert ON public.points_ledger
  FOR INSERT
  WITH CHECK (public.traces_is_super_admin() OR public.traces_app_role() = 'judge');

-- 8. Strictly Private Participant / Registration / Order / Payment Tables
DROP POLICY IF EXISTS p1_select ON public.participants;
CREATE POLICY p1_select ON public.participants
  FOR SELECT
  USING (
    public.traces_is_admin()
    OR id = public.traces_app_participant_id()
    OR (public.traces_app_user_id() IS NOT NULL AND user_id = public.traces_app_user_id())
  );

DROP POLICY IF EXISTS p1_write ON public.participants;
CREATE POLICY p1_write ON public.participants
  FOR INSERT
  WITH CHECK (
    public.traces_is_super_admin()
    OR public.traces_app_role() IN ('registration_staff', 'registration_desk', 'system_worker')
  );

DROP POLICY IF EXISTS p1_update ON public.participants;
CREATE POLICY p1_update ON public.participants
  FOR UPDATE
  USING (public.traces_is_admin() OR id = public.traces_app_participant_id())
  WITH CHECK (public.traces_is_admin() OR id = public.traces_app_participant_id());

DROP POLICY IF EXISTS p1_delete ON public.participants;
CREATE POLICY p1_delete ON public.participants
  FOR DELETE
  USING (public.traces_is_super_admin());

DROP POLICY IF EXISTS p1_select ON public.registrations;
CREATE POLICY p1_select ON public.registrations
  FOR SELECT
  USING (
    public.traces_is_admin()
    OR leader_participant_id = public.traces_app_participant_id()
  );

DROP POLICY IF EXISTS p1_write ON public.registrations;
CREATE POLICY p1_write ON public.registrations
  FOR ALL
  USING (
    public.traces_is_super_admin()
    OR public.traces_app_role() IN ('registration_staff', 'registration_desk', 'system_worker')
  )
  WITH CHECK (
    public.traces_is_super_admin()
    OR public.traces_app_role() IN ('registration_staff', 'registration_desk', 'system_worker')
  );

DROP POLICY IF EXISTS p1_select ON public.event_registrations;
CREATE POLICY p1_select ON public.event_registrations
  FOR SELECT
  USING (
    public.traces_is_admin()
    OR participant_id = public.traces_app_participant_id()
  );

DROP POLICY IF EXISTS p1_insert ON public.event_registrations;
CREATE POLICY p1_insert ON public.event_registrations
  FOR INSERT
  WITH CHECK (
    public.traces_is_super_admin()
    OR public.traces_app_role() IN ('registration_staff', 'registration_desk', 'system_worker')
  );

DROP POLICY IF EXISTS p1_update ON public.event_registrations;
CREATE POLICY p1_update ON public.event_registrations
  FOR UPDATE
  USING (
    public.traces_is_super_admin()
    OR public.traces_app_role() IN ('registration_staff', 'registration_desk')
    OR (
      public.traces_app_role() IN ('coordinator', 'event_coordinator', 'judge')
      AND public.traces_app_category() IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM public.events e
        WHERE e.slug = event_registrations.event_slug
          AND e.category_slug = public.traces_app_category()
      )
    )
  )
  WITH CHECK (
    public.traces_is_super_admin()
    OR public.traces_app_role() IN ('registration_staff', 'registration_desk')
    OR (
      public.traces_app_role() IN ('coordinator', 'event_coordinator', 'judge')
      AND public.traces_app_category() IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM public.events e
        WHERE e.slug = event_registrations.event_slug
          AND e.category_slug = public.traces_app_category()
      )
    )
  );

DROP POLICY IF EXISTS p1_delete ON public.event_registrations;
CREATE POLICY p1_delete ON public.event_registrations
  FOR DELETE
  USING (public.traces_is_super_admin());

DROP POLICY IF EXISTS p1_select ON public.orders;
CREATE POLICY p1_select ON public.orders
  FOR SELECT
  USING (
    public.traces_is_admin()
    OR participant_id = public.traces_app_participant_id()
  );

DROP POLICY IF EXISTS p1_write ON public.orders;
CREATE POLICY p1_write ON public.orders
  FOR ALL
  USING (public.traces_is_super_admin() OR public.traces_app_role() = 'system_worker')
  WITH CHECK (public.traces_is_super_admin() OR public.traces_app_role() = 'system_worker');

DROP POLICY IF EXISTS p1_select ON public.payments;
CREATE POLICY p1_select ON public.payments
  FOR SELECT
  USING (
    public.traces_is_admin()
    OR EXISTS (
      SELECT 1 FROM public.registrations r
      WHERE r.id = payments.registration_id
        AND r.leader_participant_id = public.traces_app_participant_id()
    )
  );

DROP POLICY IF EXISTS p1_write ON public.payments;
CREATE POLICY p1_write ON public.payments
  FOR ALL
  USING (public.traces_is_super_admin() OR public.traces_app_role() = 'system_worker')
  WITH CHECK (public.traces_is_super_admin() OR public.traces_app_role() = 'system_worker');

DROP POLICY IF EXISTS p1_select ON public.teams;
CREATE POLICY p1_select ON public.teams
  FOR SELECT
  USING (
    public.traces_is_admin()
    OR leader_participant_id = public.traces_app_participant_id()
  );

DROP POLICY IF EXISTS p1_write ON public.teams;
CREATE POLICY p1_write ON public.teams
  FOR ALL
  USING (public.traces_is_admin() OR public.traces_app_role() = 'system_worker')
  WITH CHECK (public.traces_is_admin() OR public.traces_app_role() = 'system_worker');

DROP POLICY IF EXISTS p1_select ON public.team_members;
CREATE POLICY p1_select ON public.team_members
  FOR SELECT
  USING (
    public.traces_is_admin()
    OR participant_id = public.traces_app_participant_id()
    OR EXISTS (
      SELECT 1 FROM public.registrations r
      WHERE r.id = team_members.registration_id
        AND r.leader_participant_id = public.traces_app_participant_id()
    )
  );

DROP POLICY IF EXISTS p1_write ON public.team_members;
CREATE POLICY p1_write ON public.team_members
  FOR ALL
  USING (public.traces_is_admin() OR public.traces_app_role() = 'system_worker')
  WITH CHECK (public.traces_is_admin() OR public.traces_app_role() = 'system_worker');

DROP POLICY IF EXISTS p1_select ON public.qr_passes;
CREATE POLICY p1_select ON public.qr_passes
  FOR SELECT
  USING (
    public.traces_is_admin()
    OR participant_id = public.traces_app_participant_id()
  );

DROP POLICY IF EXISTS p1_write ON public.qr_passes;
CREATE POLICY p1_write ON public.qr_passes
  FOR ALL
  USING (public.traces_is_admin() OR public.traces_app_role() = 'system_worker')
  WITH CHECK (public.traces_is_admin() OR public.traces_app_role() = 'system_worker');

DROP POLICY IF EXISTS p1_select ON public.attendance;
CREATE POLICY p1_select ON public.attendance
  FOR SELECT
  USING (
    public.traces_is_admin()
    OR participant_id = public.traces_app_participant_id()
  );

DROP POLICY IF EXISTS p1_write ON public.attendance;
CREATE POLICY p1_write ON public.attendance
  FOR ALL
  USING (
    public.traces_is_super_admin()
    OR public.traces_app_role() IN ('registration_staff', 'registration_desk')
    OR (
      public.traces_app_role() IN ('coordinator', 'event_coordinator')
      AND (
        event_slug IS NULL
        OR EXISTS (
          SELECT 1 FROM public.events e
          WHERE e.slug = attendance.event_slug
            AND e.category_slug = public.traces_app_category()
        )
      )
    )
  )
  WITH CHECK (
    public.traces_is_super_admin()
    OR public.traces_app_role() IN ('registration_staff', 'registration_desk')
    OR (
      public.traces_app_role() IN ('coordinator', 'event_coordinator')
      AND (
        event_slug IS NULL
        OR EXISTS (
          SELECT 1 FROM public.events e
          WHERE e.slug = attendance.event_slug
            AND e.category_slug = public.traces_app_category()
        )
      )
    )
  );

DROP POLICY IF EXISTS p1_select ON public.notifications;
CREATE POLICY p1_select ON public.notifications
  FOR SELECT
  USING (
    public.traces_is_admin()
    OR recipient_participant_id = public.traces_app_participant_id()
  );

DROP POLICY IF EXISTS p1_write ON public.notifications;
CREATE POLICY p1_write ON public.notifications
  FOR ALL
  USING (public.traces_is_admin() OR public.traces_app_role() = 'system_worker')
  WITH CHECK (public.traces_is_admin() OR public.traces_app_role() = 'system_worker');

DROP POLICY IF EXISTS p1_admin ON public.consent_log;
CREATE POLICY p1_admin ON public.consent_log
  FOR ALL
  USING (public.traces_is_admin() OR public.traces_app_role() = 'system_worker')
  WITH CHECK (public.traces_is_admin() OR public.traces_app_role() = 'system_worker');

-- 9. Admin, Security, Audit & Auth Core Tables
DROP POLICY IF EXISTS p1_select ON public.admin_users;
CREATE POLICY p1_select ON public.admin_users
  FOR SELECT
  USING (
    public.traces_is_super_admin()
    OR (public.traces_app_user_id() IS NOT NULL AND user_id = public.traces_app_user_id())
    OR public.traces_app_role() = 'auth_adapter'
  );

DROP POLICY IF EXISTS p1_write ON public.admin_users;
CREATE POLICY p1_write ON public.admin_users
  FOR ALL
  USING (public.traces_is_super_admin())
  WITH CHECK (public.traces_is_super_admin());

DROP POLICY IF EXISTS p1_select ON public.admin_roles;
CREATE POLICY p1_select ON public.admin_roles
  FOR SELECT
  USING (
    public.traces_is_super_admin()
    OR (public.traces_app_user_id() IS NOT NULL AND user_id = public.traces_app_user_id())
    OR public.traces_app_role() = 'auth_adapter'
  );

DROP POLICY IF EXISTS p1_write ON public.admin_roles;
CREATE POLICY p1_write ON public.admin_roles
  FOR ALL
  USING (public.traces_is_super_admin())
  WITH CHECK (public.traces_is_super_admin());

DROP POLICY IF EXISTS p1_select ON public.audit_log;
CREATE POLICY p1_select ON public.audit_log
  FOR SELECT
  USING (public.traces_is_admin());

DROP POLICY IF EXISTS p1_insert ON public.audit_log;
CREATE POLICY p1_insert ON public.audit_log
  FOR INSERT
  WITH CHECK (public.traces_is_admin() OR public.traces_app_role() = 'system_worker');

DROP POLICY IF EXISTS p1_select ON public.audit_logs;
CREATE POLICY p1_select ON public.audit_logs
  FOR SELECT
  USING (public.traces_is_admin());

DROP POLICY IF EXISTS p1_insert ON public.audit_logs;
CREATE POLICY p1_insert ON public.audit_logs
  FOR INSERT
  WITH CHECK (public.traces_is_admin() OR public.traces_app_role() = 'system_worker');

DROP POLICY IF EXISTS p1_admin ON public.lookup_attempts;
CREATE POLICY p1_admin ON public.lookup_attempts
  FOR ALL
  USING (public.traces_is_admin() OR public.traces_app_role() = 'system_worker')
  WITH CHECK (public.traces_is_admin() OR public.traces_app_role() = 'system_worker');

DROP POLICY IF EXISTS p1_admin ON public.rate_limit_buckets;
CREATE POLICY p1_admin ON public.rate_limit_buckets
  FOR ALL
  USING (public.traces_is_admin() OR public.traces_app_role() = 'system_worker')
  WITH CHECK (public.traces_is_admin() OR public.traces_app_role() = 'system_worker');

-- Better Auth tables (only auth_adapter / owner / super_admin)
DROP POLICY IF EXISTS p1_auth ON public."user";
CREATE POLICY p1_auth ON public."user"
  FOR ALL
  USING (
    public.traces_app_role() = 'auth_adapter'
    OR public.traces_is_super_admin()
    OR (public.traces_app_user_id() IS NOT NULL AND id = public.traces_app_user_id())
  )
  WITH CHECK (
    public.traces_app_role() = 'auth_adapter'
    OR public.traces_is_super_admin()
    OR (public.traces_app_user_id() IS NOT NULL AND id = public.traces_app_user_id())
  );

DO $$
DECLARE
  auth_tbl text;
BEGIN
  FOREACH auth_tbl IN ARRAY ARRAY['session', 'account', 'verification', 'two_factor']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS p1_auth ON public.%I', auth_tbl);
    EXECUTE format(
      'CREATE POLICY p1_auth ON public.%I FOR ALL USING (public.traces_app_role() = ''auth_adapter'' OR public.traces_is_super_admin()) WITH CHECK (public.traces_app_role() = ''auth_adapter'' OR public.traces_is_super_admin())',
      auth_tbl
    );
  END LOOP;
END $$;
