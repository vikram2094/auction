-- TURF AUCTION - Live Match Scoring Schema, RLS, and Atomic RPCs
-- Connects directly to existing auctions, teams, players, and player_profiles tables.

-- ============================================================================
-- 1. MATCHES & PERMISSIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auction_id UUID NOT NULL REFERENCES public.auctions(id) ON DELETE CASCADE,
  match_name TEXT NOT NULL,
  format TEXT NOT NULL DEFAULT 'Turf T10',
  overs_per_innings INTEGER NOT NULL DEFAULT 10 CHECK (overs_per_innings >= 1 AND overs_per_innings <= 50),
  players_per_team INTEGER NOT NULL DEFAULT 8 CHECK (players_per_team >= 2 AND players_per_team <= 15),
  team1_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  team2_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  toss_winner_team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  toss_decision TEXT CHECK (toss_decision IN ('bat', 'bowl')),
  status TEXT NOT NULL DEFAULT 'live' CHECK (status IN ('setup', 'live', 'innings_break', 'completed')),
  current_innings_number INTEGER NOT NULL DEFAULT 1 CHECK (current_innings_number IN (1, 2)),
  host_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  results_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.match_scorers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'viewer' CHECK (role IN ('host', 'scorer', 'viewer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (match_id, user_id)
);

-- ============================================================================
-- 2. INNINGS, PLAYERS, BATTING & BOWLING STATS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.match_innings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  innings_number INTEGER NOT NULL CHECK (innings_number IN (1, 2)),
  batting_team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  bowling_team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  total_runs INTEGER NOT NULL DEFAULT 0,
  total_wickets INTEGER NOT NULL DEFAULT 0,
  legal_balls INTEGER NOT NULL DEFAULT 0,
  extras_wides INTEGER NOT NULL DEFAULT 0,
  extras_no_balls INTEGER NOT NULL DEFAULT 0,
  extras_byes INTEGER NOT NULL DEFAULT 0,
  extras_leg_byes INTEGER NOT NULL DEFAULT 0,
  extras_penalty INTEGER NOT NULL DEFAULT 0,
  target_runs INTEGER,
  striker_player_id UUID REFERENCES public.players(id) ON DELETE SET NULL,
  non_striker_player_id UUID REFERENCES public.players(id) ON DELETE SET NULL,
  current_bowler_player_id UUID REFERENCES public.players(id) ON DELETE SET NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (match_id, innings_number)
);

CREATE TABLE IF NOT EXISTS public.match_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  player_profile_id UUID REFERENCES public.player_profiles(id) ON DELETE SET NULL,
  batting_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE (match_id, player_id)
);

CREATE TABLE IF NOT EXISTS public.match_batting_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  innings_id UUID NOT NULL REFERENCES public.match_innings(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  runs INTEGER NOT NULL DEFAULT 0,
  balls_faced INTEGER NOT NULL DEFAULT 0,
  fours INTEGER NOT NULL DEFAULT 0,
  sixes INTEGER NOT NULL DEFAULT 0,
  is_out BOOLEAN NOT NULL DEFAULT FALSE,
  dismissal_type TEXT,
  dismissed_by_bowler_id UUID REFERENCES public.players(id) ON DELETE SET NULL,
  UNIQUE (innings_id, player_id)
);

CREATE TABLE IF NOT EXISTS public.match_bowling_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  innings_id UUID NOT NULL REFERENCES public.match_innings(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  legal_balls INTEGER NOT NULL DEFAULT 0,
  maidens INTEGER NOT NULL DEFAULT 0,
  runs_conceded INTEGER NOT NULL DEFAULT 0,
  wickets INTEGER NOT NULL DEFAULT 0,
  UNIQUE (innings_id, player_id)
);

-- ============================================================================
-- 3. SCORING EVENTS, COMMENTARY & RESULTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.match_scoring_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  innings_id UUID NOT NULL REFERENCES public.match_innings(id) ON DELETE CASCADE,
  sequence_no INTEGER NOT NULL,
  over_number INTEGER NOT NULL,
  ball_in_over INTEGER NOT NULL,
  striker_id UUID REFERENCES public.players(id) ON DELETE SET NULL,
  non_striker_id UUID REFERENCES public.players(id) ON DELETE SET NULL,
  bowler_id UUID REFERENCES public.players(id) ON DELETE SET NULL,
  runs_off_bat INTEGER NOT NULL DEFAULT 0,
  extra_type TEXT CHECK (extra_type IN ('wide', 'noball', 'bye', 'legbye', 'penalty')),
  extra_runs INTEGER NOT NULL DEFAULT 0,
  is_legal_delivery BOOLEAN NOT NULL DEFAULT TRUE,
  is_wicket BOOLEAN NOT NULL DEFAULT FALSE,
  wicket_type TEXT,
  outgoing_player_id UUID REFERENCES public.players(id) ON DELETE SET NULL,
  incoming_player_id UUID REFERENCES public.players(id) ON DELETE SET NULL,
  recorded_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  edited_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.match_commentary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  innings_number INTEGER NOT NULL,
  event_id UUID REFERENCES public.match_scoring_events(id) ON DELETE CASCADE,
  over_ball TEXT NOT NULL,
  text TEXT NOT NULL,
  is_manual BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.match_results (
  match_id UUID PRIMARY KEY REFERENCES public.matches(id) ON DELETE CASCADE,
  winner_team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  winning_margin TEXT NOT NULL,
  top_scorer_player_id UUID REFERENCES public.players(id) ON DELETE SET NULL,
  top_bowler_player_id UUID REFERENCES public.players(id) ON DELETE SET NULL,
  mom_player_id UUID REFERENCES public.players(id) ON DELETE SET NULL,
  total_fours INTEGER NOT NULL DEFAULT 0,
  total_sixes INTEGER NOT NULL DEFAULT 0,
  summary_text TEXT NOT NULL,
  confirmed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  confirmed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_matches_auction ON public.matches(auction_id);
CREATE INDEX IF NOT EXISTS idx_mse_innings_seq ON public.match_scoring_events(innings_id, sequence_no);
CREATE INDEX IF NOT EXISTS idx_mc_match ON public.match_commentary(match_id, created_at DESC);

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_scorers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_innings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_batting_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_bowling_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_scoring_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_commentary ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_results ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_match_scorer(p_match_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.matches m
    LEFT JOIN public.match_scorers ms ON ms.match_id = m.id AND ms.user_id = public.current_app_user_id()
    WHERE m.id = p_match_id
      AND (m.host_user_id = public.current_app_user_id() OR ms.role IN ('host', 'scorer'))
  );
$$;

CREATE OR REPLACE FUNCTION public.is_match_host(p_match_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.matches m
    WHERE m.id = p_match_id AND m.host_user_id = public.current_app_user_id()
  );
$$;

-- Read policies (anyone with auction access or public match link can watch live scores)
CREATE POLICY "matches_select_all" ON public.matches FOR SELECT USING (true);
CREATE POLICY "matches_modify_host" ON public.matches FOR ALL USING (public.is_match_host(id) OR host_user_id = public.current_app_user_id());

CREATE POLICY "scorers_select_all" ON public.match_scorers FOR SELECT USING (true);
CREATE POLICY "scorers_modify_host" ON public.match_scorers FOR ALL USING (public.is_match_host(match_id));

CREATE POLICY "innings_select_all" ON public.match_innings FOR SELECT USING (true);
CREATE POLICY "innings_modify_scorer" ON public.match_innings FOR ALL USING (public.is_match_scorer(match_id));

CREATE POLICY "mp_select_all" ON public.match_players FOR SELECT USING (true);
CREATE POLICY "mp_modify_host" ON public.match_players FOR ALL USING (public.is_match_host(match_id));

CREATE POLICY "mbs_select_all" ON public.match_batting_stats FOR SELECT USING (true);
CREATE POLICY "mbs_modify_scorer" ON public.match_batting_stats
  FOR ALL USING (EXISTS (SELECT 1 FROM public.match_innings mi WHERE mi.id = innings_id AND public.is_match_scorer(mi.match_id)));

CREATE POLICY "mbowl_select_all" ON public.match_bowling_stats FOR SELECT USING (true);
CREATE POLICY "mbowl_modify_scorer" ON public.match_bowling_stats
  FOR ALL USING (EXISTS (SELECT 1 FROM public.match_innings mi WHERE mi.id = innings_id AND public.is_match_scorer(mi.match_id)));

CREATE POLICY "mse_select_all" ON public.match_scoring_events FOR SELECT USING (true);
CREATE POLICY "mse_insert_scorer" ON public.match_scoring_events FOR INSERT WITH CHECK (public.is_match_scorer(match_id));
CREATE POLICY "mse_update_host" ON public.match_scoring_events FOR UPDATE USING (public.is_match_host(match_id));

CREATE POLICY "mc_select_all" ON public.match_commentary FOR SELECT USING (true);
CREATE POLICY "mc_insert_scorer" ON public.match_commentary FOR INSERT WITH CHECK (public.is_match_scorer(match_id));

CREATE POLICY "mr_select_all" ON public.match_results FOR SELECT USING (true);
CREATE POLICY "mr_modify_host" ON public.match_results FOR ALL USING (public.is_match_host(match_id));

-- Enable Realtime on live scoring tables
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.matches;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.match_innings;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.match_batting_stats;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.match_bowling_stats;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.match_scoring_events;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.match_commentary;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.match_results;
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;

