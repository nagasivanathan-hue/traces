-- P5 Migration: Leaderboard Rank Snapshots, Default Points Config, and Privacy-Safe Participant Counts

CREATE TABLE IF NOT EXISTS leaderboard_snapshots (
  id serial PRIMARY KEY,
  previous_ranks_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  current_ranks_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  reason text NOT NULL DEFAULT 'publish',
  triggered_by_user_id text REFERENCES "user"(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS leaderboard_snapshots_created_idx
  ON leaderboard_snapshots (created_at DESC);

ALTER TABLE leaderboard_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE leaderboard_snapshots FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS p5_select ON public.leaderboard_snapshots;
CREATE POLICY p5_select ON public.leaderboard_snapshots
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS p5_insert ON public.leaderboard_snapshots;
CREATE POLICY p5_insert ON public.leaderboard_snapshots
  FOR INSERT
  WITH CHECK (public.traces_is_super_admin() OR public.traces_app_role() = 'judge');

-- Default configurable scoring tiers (editable in /admin -> Points Config)
INSERT INTO points_config (position, label, points)
VALUES
  (1, 'Winner (1st Place)', 10),
  (2, 'Runner-up (2nd Place)', 7),
  (3, 'Second Runner-up (3rd Place)', 5),
  (4, 'Other / Special Mention', 2)
ON CONFLICT (position) DO NOTHING;

-- Privacy-safe SQL aggregate returning ONLY college participant counts (zero PII rows exposed to anon RLS)
CREATE OR REPLACE FUNCTION public.get_college_participant_counts()
RETURNS TABLE(college_id integer, participant_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.college_id,
    COUNT(p.id)::bigint AS participant_count
  FROM public.participants p
  JOIN public.colleges c ON c.id = p.college_id
  WHERE c.status = 'approved'
    AND p.college_id IS NOT NULL
  GROUP BY p.college_id;
$$;

REVOKE ALL ON FUNCTION public.get_college_participant_counts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_college_participant_counts() TO traces_app;
