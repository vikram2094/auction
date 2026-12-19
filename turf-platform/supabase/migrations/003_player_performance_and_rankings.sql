-- TURF PLATFORM - Shared Player Performance, Match Statistics, and Rankings
-- Run after 001_initial_schema.sql and 002_player_portal.sql in the SAME Supabase project.

-- ============================================================================
-- 1. PLAYER_MATCH_STATISTICS (Per-Match Records)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.player_match_statistics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_profile_id UUID NOT NULL REFERENCES public.player_profiles(id) ON DELETE CASCADE,
  match_name TEXT NOT NULL,
  match_date DATE NOT NULL DEFAULT CURRENT_DATE,
  runs_scored INTEGER NOT NULL DEFAULT 0 CHECK (runs_scored >= 0),
  balls_faced INTEGER NOT NULL DEFAULT 0 CHECK (balls_faced >= 0),
  wickets_taken INTEGER NOT NULL DEFAULT 0 CHECK (wickets_taken >= 0),
  overs_bowled NUMERIC(4,1) NOT NULL DEFAULT 0 CHECK (overs_bowled >= 0),
  runs_conceded INTEGER NOT NULL DEFAULT 0 CHECK (runs_conceded >= 0),
  catches INTEGER NOT NULL DEFAULT 0 CHECK (catches >= 0),
  run_outs INTEGER NOT NULL DEFAULT 0 CHECK (run_outs >= 0),
  is_mom BOOLEAN NOT NULL DEFAULT FALSE,
  verification_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending', 'verified', 'corrected')),
  verified_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pms_profile_date
  ON public.player_match_statistics(player_profile_id, match_date DESC);

-- ============================================================================
-- 2. PLAYER_PERFORMANCE (Aggregated Career Performance)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.player_performance (
  player_profile_id UUID PRIMARY KEY REFERENCES public.player_profiles(id) ON DELETE CASCADE,
  matches_played INTEGER NOT NULL DEFAULT 0,
  total_runs INTEGER NOT NULL DEFAULT 0,
  total_balls_faced INTEGER NOT NULL DEFAULT 0,
  total_wickets INTEGER NOT NULL DEFAULT 0,
  total_overs_bowled NUMERIC(6,1) NOT NULL DEFAULT 0,
  total_runs_conceded INTEGER NOT NULL DEFAULT 0,
  total_catches INTEGER NOT NULL DEFAULT 0,
  total_run_outs INTEGER NOT NULL DEFAULT 0,
  mom_awards INTEGER NOT NULL DEFAULT 0,
  strike_rate NUMERIC(6,2) NOT NULL DEFAULT 0,
  economy_rate NUMERIC(5,2) NOT NULL DEFAULT 0,
  batting_average NUMERIC(6,2) NOT NULL DEFAULT 0,
  performance_score INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. PLAYER_RANKINGS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.player_rankings (
  player_profile_id UUID PRIMARY KEY REFERENCES public.player_profiles(id) ON DELETE CASCADE,
  rank_position INTEGER NOT NULL DEFAULT 0,
  ranking_points INTEGER NOT NULL DEFAULT 0,
  tier TEXT NOT NULL DEFAULT 'Challenger',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.player_match_statistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_rankings ENABLE ROW LEVEL SECURITY;

-- Players can submit and view their own match stats; authenticated users (hosts/players) can read verified stats
CREATE POLICY "pms_select_authenticated" ON public.player_match_statistics
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "pms_insert_own" ON public.player_match_statistics
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.player_profiles pp
      WHERE pp.id = player_profile_id AND pp.user_id = public.current_app_user_id()
    )
  );

-- Only authorized admins (service_role or explicit admin claim) can verify/correct match stats
CREATE POLICY "pms_update_admin_only" ON public.player_match_statistics
  FOR UPDATE USING ((auth.jwt() ->> 'role') = 'admin');

-- Aggregated performance and rankings are readable by authenticated users (auction hosts & players)
CREATE POLICY "pp_select_authenticated" ON public.player_performance
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "pr_select_authenticated" ON public.player_rankings
  FOR SELECT USING (auth.role() = 'authenticated');

-- ============================================================================
-- 5. AGGREGATION FUNCTION & TRIGGER
-- ============================================================================

CREATE OR REPLACE FUNCTION public.recompute_player_performance(p_profile_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_matches INTEGER;
  v_runs INTEGER;
  v_balls INTEGER;
  v_wickets INTEGER;
  v_overs NUMERIC(6,1);
  v_conceded INTEGER;
  v_catches INTEGER;
  v_run_outs INTEGER;
  v_mom INTEGER;
  v_sr NUMERIC(6,2);
  v_econ NUMERIC(5,2);
  v_avg NUMERIC(6,2);
  v_score INTEGER;
BEGIN
  SELECT
    COUNT(*),
    COALESCE(SUM(runs_scored), 0),
    COALESCE(SUM(balls_faced), 0),
    COALESCE(SUM(wickets_taken), 0),
    COALESCE(SUM(overs_bowled), 0),
    COALESCE(SUM(runs_conceded), 0),
    COALESCE(SUM(catches), 0),
    COALESCE(SUM(run_outs), 0),
    COALESCE(SUM(CASE WHEN is_mom THEN 1 ELSE 0 END), 0)
  INTO v_matches, v_runs, v_balls, v_wickets, v_overs, v_conceded, v_catches, v_run_outs, v_mom
  FROM public.player_match_statistics
  WHERE player_profile_id = p_profile_id;

  v_sr := CASE WHEN v_balls > 0 THEN ROUND((v_runs::NUMERIC / v_balls) * 100, 2) ELSE 0 END;
  v_econ := CASE WHEN v_overs > 0 THEN ROUND(v_conceded::NUMERIC / v_overs, 2) ELSE 0 END;
  v_avg := CASE WHEN v_matches > 0 THEN ROUND(v_runs::NUMERIC / v_matches, 2) ELSE 0 END;
  v_score := v_runs + (v_wickets * 25) + (v_catches * 10) + (v_run_outs * 12) + (v_mom * 40);

  INSERT INTO public.player_performance (
    player_profile_id, matches_played, total_runs, total_balls_faced, total_wickets,
    total_overs_bowled, total_runs_conceded, total_catches, total_run_outs, mom_awards,
    strike_rate, economy_rate, batting_average, performance_score, updated_at
  )
  VALUES (
    p_profile_id, v_matches, v_runs, v_balls, v_wickets,
    v_overs, v_conceded, v_catches, v_run_outs, v_mom,
    v_sr, v_econ, v_avg, v_score, NOW()
  )
  ON CONFLICT (player_profile_id) DO UPDATE SET
    matches_played = EXCLUDED.matches_played,
    total_runs = EXCLUDED.total_runs,
    total_balls_faced = EXCLUDED.total_balls_faced,
    total_wickets = EXCLUDED.total_wickets,
    total_overs_bowled = EXCLUDED.total_overs_bowled,
    total_runs_conceded = EXCLUDED.total_runs_conceded,
    total_catches = EXCLUDED.total_catches,
    total_run_outs = EXCLUDED.total_run_outs,
    mom_awards = EXCLUDED.mom_awards,
    strike_rate = EXCLUDED.strike_rate,
    economy_rate = EXCLUDED.economy_rate,
    batting_average = EXCLUDED.batting_average,
    performance_score = EXCLUDED.performance_score,
    updated_at = NOW();

  INSERT INTO public.player_rankings (player_profile_id, ranking_points, tier, updated_at)
  VALUES (
    p_profile_id,
    v_score,
    CASE
      WHEN v_score >= 600 THEN 'Icon'
      WHEN v_score >= 300 THEN 'Pro'
      WHEN v_score >= 120 THEN 'Starter'
      ELSE 'Challenger'
    END,
    NOW()
  )
  ON CONFLICT (player_profile_id) DO UPDATE SET
    ranking_points = EXCLUDED.ranking_points,
    tier = EXCLUDED.tier,
    updated_at = NOW();
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_recompute_performance()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  PERFORM public.recompute_player_performance(COALESCE(NEW.player_profile_id, OLD.player_profile_id));
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_pms_after_change ON public.player_match_statistics;
CREATE TRIGGER trg_pms_after_change
AFTER INSERT OR UPDATE OR DELETE ON public.player_match_statistics
FOR EACH ROW EXECUTE FUNCTION public.trg_recompute_performance();

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.player_match_statistics;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.player_performance;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.player_rankings;
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;

