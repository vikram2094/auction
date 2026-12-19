-- ===== 001_initial_schema.sql =====
-- TURF AUCTION - Initial PostgreSQL Schema, RLS Policies, and Atomic Auction RPCs
-- Run this migration in your Supabase SQL Editor or via `supabase db push`.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. CORE TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_uid UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.auctions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code TEXT NOT NULL UNIQUE,
  match_name TEXT NOT NULL,
  host_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'lobby'
    CHECK (status IN ('lobby', 'live', 'paused', 'completed', 'cancelled')),
  bidding_mode TEXT NOT NULL DEFAULT 'captain'
    CHECK (bidding_mode IN ('captain', 'everyone', 'auto')),
  current_auction_player_id UUID,
  round_ends_at TIMESTAMPTZ,
  paused_remaining_ms INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.auction_settings (
  auction_id UUID PRIMARY KEY REFERENCES public.auctions(id) ON DELETE CASCADE,
  player_count INTEGER NOT NULL DEFAULT 16 CHECK (player_count >= 2 AND player_count <= 200),
  team_count INTEGER NOT NULL DEFAULT 2 CHECK (team_count >= 2 AND team_count <= 16),
  starting_budget INTEGER NOT NULL DEFAULT 1000 CHECK (starting_budget > 0),
  base_price INTEGER NOT NULL DEFAULT 50 CHECK (base_price >= 0),
  bid_increment INTEGER NOT NULL DEFAULT 10 CHECK (bid_increment > 0),
  timer_seconds INTEGER NOT NULL DEFAULT 12 CHECK (timer_seconds BETWEEN 5 AND 20),
  selection_order TEXT NOT NULL DEFAULT 'rating_desc'
    CHECK (selection_order IN ('sequential', 'random', 'rating_desc', 'rating_asc')),
  rating_method TEXT NOT NULL DEFAULT 'host'
    CHECK (rating_method IN ('host', 'self', 'disabled')),
  self_rating_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  reset_timer_on_bid BOOLEAN NOT NULL DEFAULT TRUE,
  min_squad_size INTEGER NOT NULL DEFAULT 4 CHECK (min_squad_size >= 1),
  max_squad_size INTEGER NOT NULL DEFAULT 12 CHECK (max_squad_size >= 1),
  everyone_assignment_rule TEXT NOT NULL DEFAULT 'highest_bidder_team'
    CHECK (everyone_assignment_rule IN ('highest_bidder_team', 'balanced_auto', 'host_assigns')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auction_id UUID NOT NULL REFERENCES public.auctions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  color_hex TEXT NOT NULL DEFAULT '#10B981',
  captain_participant_id UUID,
  starting_budget INTEGER NOT NULL CHECK (starting_budget > 0),
  remaining_budget INTEGER NOT NULL CHECK (remaining_budget >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (auction_id, name)
);

CREATE TABLE IF NOT EXISTS public.auction_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auction_id UUID NOT NULL REFERENCES public.auctions(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  guest_token TEXT,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'player'
    CHECK (role IN ('host', 'captain', 'player', 'spectator')),
  team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  is_ready BOOLEAN NOT NULL DEFAULT FALSE,
  is_connected BOOLEAN NOT NULL DEFAULT TRUE,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (auction_id, user_id),
  UNIQUE (auction_id, guest_token),
  UNIQUE (auction_id, display_name)
);

ALTER TABLE public.teams
  DROP CONSTRAINT IF EXISTS fk_teams_captain_participant;
ALTER TABLE public.teams
  ADD CONSTRAINT fk_teams_captain_participant
  FOREIGN KEY (captain_participant_id)
  REFERENCES public.auction_participants(id)
  ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auction_id UUID NOT NULL REFERENCES public.auctions(id) ON DELETE CASCADE,
  participant_id UUID REFERENCES public.auction_participants(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  avatar_url TEXT,
  playing_style TEXT NOT NULL DEFAULT 'All-Rounder'
    CHECK (playing_style IN ('Batsman', 'Bowler', 'All-Rounder', 'Wicketkeeper')),
  is_wicketkeeper BOOLEAN NOT NULL DEFAULT FALSE,
  base_price INTEGER NOT NULL DEFAULT 50 CHECK (base_price >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (auction_id, name)
);

CREATE TABLE IF NOT EXISTS public.player_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL UNIQUE REFERENCES public.players(id) ON DELETE CASCADE,
  auction_id UUID NOT NULL REFERENCES public.auctions(id) ON DELETE CASCADE,
  rated_by_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  batting INTEGER CHECK (batting BETWEEN 1 AND 100),
  bowling INTEGER CHECK (bowling BETWEEN 1 AND 100),
  fielding INTEGER CHECK (fielding BETWEEN 1 AND 100),
  wicketkeeping INTEGER CHECK (wicketkeeping BETWEEN 1 AND 100),
  overall INTEGER CHECK (overall BETWEEN 1 AND 100),
  rating_source TEXT NOT NULL DEFAULT 'host'
    CHECK (rating_source IN ('host', 'self', 'auto')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.auction_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auction_id UUID NOT NULL REFERENCES public.auctions(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'active', 'sold', 'unsold', 'skipped')),
  current_bid INTEGER NOT NULL DEFAULT 0 CHECK (current_bid >= 0),
  highest_bidder_team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  highest_bidder_participant_id UUID REFERENCES public.auction_participants(id) ON DELETE SET NULL,
  sold_price INTEGER CHECK (sold_price IS NULL OR sold_price >= 0),
  sold_to_team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  sold_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (auction_id, player_id)
);

CREATE TABLE IF NOT EXISTS public.bids (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auction_id UUID NOT NULL REFERENCES public.auctions(id) ON DELETE CASCADE,
  auction_player_id UUID NOT NULL REFERENCES public.auction_players(id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES public.auction_participants(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL CHECK (amount > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.team_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auction_id UUID NOT NULL REFERENCES public.auctions(id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  purchase_price INTEGER NOT NULL CHECK (purchase_price >= 0),
  acquired_via TEXT NOT NULL DEFAULT 'auction'
    CHECK (acquired_via IN ('auction', 'auto', 'captain')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (auction_id, player_id)
);

CREATE TABLE IF NOT EXISTS public.auction_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auction_id UUID NOT NULL REFERENCES public.auctions(id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 2. INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_auctions_room_code ON public.auctions(room_code);
CREATE INDEX IF NOT EXISTS idx_auctions_status ON public.auctions(status);
CREATE INDEX IF NOT EXISTS idx_participants_auction ON public.auction_participants(auction_id);
CREATE INDEX IF NOT EXISTS idx_teams_auction ON public.teams(auction_id);
CREATE INDEX IF NOT EXISTS idx_players_auction ON public.players(auction_id);
CREATE INDEX IF NOT EXISTS idx_auction_players_auction_status ON public.auction_players(auction_id, status, sort_order);
CREATE INDEX IF NOT EXISTS idx_bids_auction_player ON public.bids(auction_player_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_team_players_team ON public.team_players(team_id);
CREATE INDEX IF NOT EXISTS idx_events_auction ON public.auction_events(auction_id, created_at DESC);

-- ============================================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auctions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auction_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auction_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auction_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auction_events ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.current_app_user_id()
RETURNS UUID
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT id FROM public.users WHERE auth_uid = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_auction_member(p_auction_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.auctions a
    LEFT JOIN public.auction_participants ap
      ON ap.auction_id = a.id AND ap.user_id = public.current_app_user_id()
    WHERE a.id = p_auction_id
      AND (a.host_user_id = public.current_app_user_id() OR ap.id IS NOT NULL)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_auction_host(p_auction_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.auctions a
    WHERE a.id = p_auction_id
      AND a.host_user_id = public.current_app_user_id()
  );
$$;

-- Users: read own profile or members in same auction
CREATE POLICY "users_select_own" ON public.users
  FOR SELECT USING (auth_uid = auth.uid());
CREATE POLICY "users_insert_own" ON public.users
  FOR INSERT WITH CHECK (auth_uid = auth.uid());
CREATE POLICY "users_update_own" ON public.users
  FOR UPDATE USING (auth_uid = auth.uid());

-- Auctions: members can read; authenticated users can create; host can update
CREATE POLICY "auctions_select_member" ON public.auctions
  FOR SELECT USING (public.is_auction_member(id));
CREATE POLICY "auctions_insert_auth" ON public.auctions
  FOR INSERT WITH CHECK (host_user_id = public.current_app_user_id());
CREATE POLICY "auctions_update_host" ON public.auctions
  FOR UPDATE USING (public.is_auction_host(id));

-- Settings, Teams, Players, Ratings, AuctionPlayers, Bids, TeamPlayers, Events
CREATE POLICY "settings_select_member" ON public.auction_settings
  FOR SELECT USING (public.is_auction_member(auction_id));
CREATE POLICY "settings_modify_host" ON public.auction_settings
  FOR ALL USING (public.is_auction_host(auction_id));

CREATE POLICY "teams_select_member" ON public.teams
  FOR SELECT USING (public.is_auction_member(auction_id));
CREATE POLICY "teams_modify_host" ON public.teams
  FOR ALL USING (public.is_auction_host(auction_id));

CREATE POLICY "participants_select_member" ON public.auction_participants
  FOR SELECT USING (public.is_auction_member(auction_id));
CREATE POLICY "participants_insert_self" ON public.auction_participants
  FOR INSERT WITH CHECK (user_id = public.current_app_user_id() OR public.is_auction_host(auction_id));
CREATE POLICY "participants_update_self_or_host" ON public.auction_participants
  FOR UPDATE USING (user_id = public.current_app_user_id() OR public.is_auction_host(auction_id));

CREATE POLICY "players_select_member" ON public.players
  FOR SELECT USING (public.is_auction_member(auction_id));
CREATE POLICY "players_modify_host" ON public.players
  FOR ALL USING (public.is_auction_host(auction_id));

CREATE POLICY "ratings_select_member" ON public.player_ratings
  FOR SELECT USING (public.is_auction_member(auction_id));
CREATE POLICY "ratings_modify_host" ON public.player_ratings
  FOR ALL USING (public.is_auction_host(auction_id));

CREATE POLICY "auction_players_select_member" ON public.auction_players
  FOR SELECT USING (public.is_auction_member(auction_id));
CREATE POLICY "auction_players_modify_host" ON public.auction_players
  FOR ALL USING (public.is_auction_host(auction_id));

CREATE POLICY "bids_select_member" ON public.bids
  FOR SELECT USING (public.is_auction_member(auction_id));

CREATE POLICY "team_players_select_member" ON public.team_players
  FOR SELECT USING (public.is_auction_member(auction_id));

CREATE POLICY "events_select_member" ON public.auction_events
  FOR SELECT USING (public.is_auction_member(auction_id));

-- ============================================================================
-- 4. ATOMIC TRANSACTIONAL RPCs (SERVER SOURCE OF TRUTH)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.place_bid(
  p_auction_id UUID,
  p_auction_player_id UUID,
  p_team_id UUID,
  p_participant_id UUID,
  p_amount INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_auction public.auctions%ROWTYPE;
  v_settings public.auction_settings%ROWTYPE;
  v_ap public.auction_players%ROWTYPE;
  v_player public.players%ROWTYPE;
  v_team public.teams%ROWTYPE;
  v_participant public.auction_participants%ROWTYPE;
  v_current_squad_count INTEGER;
  v_min_required INTEGER;
  v_new_ends_at TIMESTAMPTZ;
BEGIN
  -- Lock auction & active player row to prevent simultaneous bid race conditions
  SELECT * INTO v_auction FROM public.auctions WHERE id = p_auction_id FOR UPDATE;
  IF NOT FOUND OR v_auction.status <> 'live' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Auction is not currently live.');
  END IF;

  SELECT * INTO v_settings FROM public.auction_settings WHERE auction_id = p_auction_id;
  SELECT * INTO v_ap FROM public.auction_players WHERE id = p_auction_player_id AND auction_id = p_auction_id FOR UPDATE;
  IF NOT FOUND OR v_ap.status <> 'active' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Player is not active for bidding.');
  END IF;

  SELECT * INTO v_player FROM public.players WHERE id = v_ap.player_id;
  SELECT * INTO v_team FROM public.teams WHERE id = p_team_id AND auction_id = p_auction_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Team not found in this auction.');
  END IF;

  SELECT * INTO v_participant FROM public.auction_participants WHERE id = p_participant_id AND auction_id = p_auction_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Participant not authorized in this auction.');
  END IF;

  -- Authorization check by bidding mode
  IF v_auction.bidding_mode = 'captain' AND v_participant.role NOT IN ('captain', 'host') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Only team captains can bid in Captain Mode.');
  END IF;

  -- Prevent duplicate consecutive bid by same team
  IF v_ap.highest_bidder_team_id = p_team_id AND v_ap.current_bid > 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Your team already holds the highest bid.');
  END IF;

  -- Validate bid amount
  v_min_required := CASE
    WHEN v_ap.current_bid = 0 THEN GREATEST(v_player.base_price, v_settings.base_price)
    ELSE v_ap.current_bid + v_settings.bid_increment
  END;

  IF p_amount < v_min_required THEN
    RETURN jsonb_build_object('ok', false, 'error', format('Minimum valid bid is %s credits.', v_min_required));
  END IF;

  -- Check squad size limit & budget
  SELECT COUNT(*) INTO v_current_squad_count FROM public.team_players WHERE team_id = p_team_id;
  IF v_current_squad_count >= v_settings.max_squad_size THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Team has reached maximum squad size.');
  END IF;

  IF v_team.remaining_budget < p_amount THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Insufficient team budget.');
  END IF;

  -- Insert bid record
  INSERT INTO public.bids (auction_id, auction_player_id, team_id, participant_id, amount)
  VALUES (p_auction_id, p_auction_player_id, p_team_id, p_participant_id, p_amount);

  -- Reset timer if configured
  v_new_ends_at := CASE
    WHEN v_settings.reset_timer_on_bid THEN NOW() + make_interval(secs => v_settings.timer_seconds)
    ELSE v_auction.round_ends_at
  END;

  UPDATE public.auction_players
  SET current_bid = p_amount,
      highest_bidder_team_id = p_team_id,
      highest_bidder_participant_id = p_participant_id
  WHERE id = p_auction_player_id;

  UPDATE public.auctions
  SET round_ends_at = v_new_ends_at,
      updated_at = NOW()
  WHERE id = p_auction_id;

  INSERT INTO public.auction_events (auction_id, actor_user_id, event_type, payload)
  VALUES (
    p_auction_id,
    v_participant.user_id,
    'BID_PLACED',
    jsonb_build_object(
      'auction_player_id', p_auction_player_id,
      'team_id', p_team_id,
      'amount', p_amount
    )
  );

  RETURN jsonb_build_object('ok', true, 'amount', p_amount, 'round_ends_at', v_new_ends_at);
END;
$$;

CREATE OR REPLACE FUNCTION public.finalize_player_sale(
  p_auction_id UUID,
  p_auction_player_id UUID,
  p_force_unsold BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_ap public.auction_players%ROWTYPE;
  v_team public.teams%ROWTYPE;
BEGIN
  SELECT * INTO v_ap
  FROM public.auction_players
  WHERE id = p_auction_player_id AND auction_id = p_auction_id
  FOR UPDATE;

  IF NOT FOUND OR v_ap.status <> 'active' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Player is not active.');
  END IF;

  IF p_force_unsold OR v_ap.highest_bidder_team_id IS NULL OR v_ap.current_bid = 0 THEN
    UPDATE public.auction_players
    SET status = 'unsold'
    WHERE id = p_auction_player_id;

    INSERT INTO public.auction_events (auction_id, event_type, payload)
    VALUES (p_auction_id, 'PLAYER_UNSOLD', jsonb_build_object('auction_player_id', p_auction_player_id, 'player_id', v_ap.player_id));

    RETURN jsonb_build_object('ok', true, 'outcome', 'unsold');
  END IF;

  SELECT * INTO v_team FROM public.teams WHERE id = v_ap.highest_bidder_team_id FOR UPDATE;
  IF v_team.remaining_budget < v_ap.current_bid THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Winning team has insufficient budget.');
  END IF;

  UPDATE public.teams
  SET remaining_budget = remaining_budget - v_ap.current_bid
  WHERE id = v_team.id;

  UPDATE public.auction_players
  SET status = 'sold',
      sold_price = v_ap.current_bid,
      sold_to_team_id = v_team.id,
      sold_at = NOW()
  WHERE id = p_auction_player_id;

  INSERT INTO public.team_players (auction_id, team_id, player_id, purchase_price, acquired_via)
  VALUES (p_auction_id, v_team.id, v_ap.player_id, v_ap.current_bid, 'auction');

  INSERT INTO public.auction_events (auction_id, event_type, payload)
  VALUES (
    p_auction_id,
    'PLAYER_SOLD',
    jsonb_build_object(
      'auction_player_id', p_auction_player_id,
      'player_id', v_ap.player_id,
      'team_id', v_team.id,
      'price', v_ap.current_bid
    )
  );

  RETURN jsonb_build_object('ok', true, 'outcome', 'sold', 'team_id', v_team.id, 'price', v_ap.current_bid);
END;
$$;

CREATE OR REPLACE FUNCTION public.undo_last_sale(p_auction_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_last_tp public.team_players%ROWTYPE;
BEGIN
  SELECT * INTO v_last_tp
  FROM public.team_players
  WHERE auction_id = p_auction_id AND acquired_via = 'auction'
  ORDER BY created_at DESC
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'No completed sale to undo.');
  END IF;

  DELETE FROM public.team_players WHERE id = v_last_tp.id;

  UPDATE public.teams
  SET remaining_budget = remaining_budget + v_last_tp.purchase_price
  WHERE id = v_last_tp.team_id;

  UPDATE public.auction_players
  SET status = 'unsold',
      sold_price = NULL,
      sold_to_team_id = NULL,
      sold_at = NULL,
      current_bid = 0,
      highest_bidder_team_id = NULL,
      highest_bidder_participant_id = NULL
  WHERE auction_id = p_auction_id AND player_id = v_last_tp.player_id;

  INSERT INTO public.auction_events (auction_id, actor_user_id, event_type, payload)
  VALUES (
    p_auction_id,
    public.current_app_user_id(),
    'SALE_UNDONE',
    jsonb_build_object(
      'player_id', v_last_tp.player_id,
      'team_id', v_last_tp.team_id,
      'refunded_price', v_last_tp.purchase_price
    )
  );

  RETURN jsonb_build_object('ok', true, 'player_id', v_last_tp.player_id, 'refunded_price', v_last_tp.purchase_price);
END;
$$;

-- Enable Realtime on live tables
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.auctions;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.auction_participants;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.teams;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.players;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.player_ratings;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.auction_players;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.bids;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.team_players;
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;



-- ===== 002_player_portal.sql =====
-- TURF AUCTION - Player Registration Portal Migration
-- Extends the existing TURF AUCTION database with standalone Player Profiles
-- and Auction Player Registrations + Approval & Import workflows.

-- ============================================================================
-- 1. PLAYER_PROFILES TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.player_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  player_id TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  profile_photo TEXT,
  age INTEGER CHECK (age IS NULL OR (age >= 10 AND age <= 85)),
  mobile TEXT NOT NULL,
  email TEXT,
  city TEXT NOT NULL DEFAULT '',
  playing_role TEXT NOT NULL DEFAULT 'All-rounder'
    CHECK (playing_role IN ('Batsman', 'Bowler', 'All-rounder', 'Wicketkeeper')),
  batting_style TEXT NOT NULL DEFAULT 'Right-hand'
    CHECK (batting_style IN ('Right-hand', 'Left-hand')),
  bowling_style TEXT NOT NULL DEFAULT 'Not applicable'
    CHECK (bowling_style IN (
      'Right-arm fast',
      'Left-arm fast',
      'Right-arm medium',
      'Left-arm medium',
      'Right-arm spin',
      'Left-arm spin',
      'Not applicable'
    )),
  preferred_position TEXT NOT NULL DEFAULT 'Middle order'
    CHECK (preferred_position IN ('Opening', 'Top order', 'Middle order', 'Finisher')),
  wicketkeeping BOOLEAN NOT NULL DEFAULT FALSE,
  experience TEXT NOT NULL DEFAULT 'Intermediate'
    CHECK (experience IN ('Beginner', 'Intermediate', 'Advanced')),
  batting_rating INTEGER CHECK (batting_rating IS NULL OR (batting_rating BETWEEN 1 AND 10)),
  bowling_rating INTEGER CHECK (bowling_rating IS NULL OR (bowling_rating BETWEEN 1 AND 10)),
  fielding_rating INTEGER CHECK (fielding_rating IS NULL OR (fielding_rating BETWEEN 1 AND 10)),
  wicketkeeping_rating INTEGER CHECK (wicketkeeping_rating IS NULL OR (wicketkeeping_rating BETWEEN 1 AND 10)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_player_profiles_player_id ON public.player_profiles(player_id);
CREATE INDEX IF NOT EXISTS idx_player_profiles_full_name ON public.player_profiles(full_name);

-- ============================================================================
-- 2. AUCTION_PLAYER_REGISTRATIONS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.auction_player_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auction_id UUID NOT NULL REFERENCES public.auctions(id) ON DELETE CASCADE,
  player_profile_id UUID NOT NULL REFERENCES public.player_profiles(id) ON DELETE CASCADE,
  registration_status TEXT NOT NULL DEFAULT 'requested'
    CHECK (registration_status IN ('requested', 'imported', 'withdrawn')),
  approval_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (auction_id, player_profile_id)
);

CREATE INDEX IF NOT EXISTS idx_apr_auction ON public.auction_player_registrations(auction_id, approval_status);
CREATE INDEX IF NOT EXISTS idx_apr_profile ON public.auction_player_registrations(player_profile_id);

-- Link players table back to player_profiles without duplicating profiles
ALTER TABLE public.players
  ADD COLUMN IF NOT EXISTS player_profile_id UUID REFERENCES public.player_profiles(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_players_auction_profile_unique
  ON public.players(auction_id, player_profile_id)
  WHERE player_profile_id IS NOT NULL;

-- ============================================================================
-- 3. PRIVACY-SAFE PUBLIC VIEW (HIDES MOBILE & PRIVATE EMAIL)
-- ============================================================================

CREATE OR REPLACE VIEW public.player_profiles_public AS
SELECT
  id,
  user_id,
  player_id,
  full_name,
  profile_photo,
  age,
  city,
  playing_role,
  batting_style,
  bowling_style,
  preferred_position,
  wicketkeeping,
  experience,
  batting_rating,
  bowling_rating,
  fielding_rating,
  wicketkeeping_rating,
  created_at,
  updated_at
FROM public.player_profiles;

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.player_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auction_player_registrations ENABLE ROW LEVEL SECURITY;

-- Players can read, insert, and update ONLY their own full profile (including mobile/email)
CREATE POLICY "player_profiles_select_own" ON public.player_profiles
  FOR SELECT USING (user_id = public.current_app_user_id());

CREATE POLICY "player_profiles_insert_own" ON public.player_profiles
  FOR INSERT WITH CHECK (user_id = public.current_app_user_id());

CREATE POLICY "player_profiles_update_own" ON public.player_profiles
  FOR UPDATE USING (user_id = public.current_app_user_id());

-- Registrations: players can read & request their own; hosts can read & approve/reject for their auctions
CREATE POLICY "apr_select_own_or_host" ON public.auction_player_registrations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.player_profiles pp
      WHERE pp.id = player_profile_id AND pp.user_id = public.current_app_user_id()
    )
    OR public.is_auction_host(auction_id)
  );

CREATE POLICY "apr_insert_own" ON public.auction_player_registrations
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.player_profiles pp
      WHERE pp.id = player_profile_id AND pp.user_id = public.current_app_user_id()
    )
    OR public.is_auction_host(auction_id)
  );

CREATE POLICY "apr_update_host" ON public.auction_player_registrations
  FOR UPDATE USING (public.is_auction_host(auction_id));

-- ============================================================================
-- 5. ATOMIC APPROVAL & IMPORT RPCs
-- ============================================================================

CREATE OR REPLACE FUNCTION public.approve_player_registration(p_registration_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_reg public.auction_player_registrations%ROWTYPE;
  v_profile public.player_profiles%ROWTYPE;
  v_settings public.auction_settings%ROWTYPE;
  v_part_id UUID;
  v_player_id UUID;
  v_style TEXT;
  v_bat INTEGER;
  v_bowl INTEGER;
  v_field INTEGER;
  v_wk INTEGER;
  v_overall INTEGER;
BEGIN
  SELECT * INTO v_reg
  FROM public.auction_player_registrations
  WHERE id = p_registration_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Registration not found.');
  END IF;

  IF NOT public.is_auction_host(v_reg.auction_id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Only the auction host can approve registrations.');
  END IF;

  SELECT * INTO v_profile FROM public.player_profiles WHERE id = v_reg.player_profile_id;
  SELECT * INTO v_settings FROM public.auction_settings WHERE auction_id = v_reg.auction_id;

  UPDATE public.auction_player_registrations
  SET approval_status = 'approved'
  WHERE id = p_registration_id;

  -- Upsert participant
  INSERT INTO public.auction_participants (auction_id, user_id, display_name, role, is_ready)
  VALUES (v_reg.auction_id, v_profile.user_id, v_profile.full_name, 'player', true)
  ON CONFLICT (auction_id, user_id) DO UPDATE SET display_name = EXCLUDED.display_name
  RETURNING id INTO v_part_id;

  v_style := CASE v_profile.playing_role
    WHEN 'All-rounder' THEN 'All-Rounder'
    ELSE v_profile.playing_role
  END;

  -- Upsert auction player
  INSERT INTO public.players (
    auction_id, participant_id, player_profile_id, name, avatar_url, playing_style, is_wicketkeeper, base_price
  )
  VALUES (
    v_reg.auction_id, v_part_id, v_profile.id, v_profile.full_name, v_profile.profile_photo,
    v_style, v_profile.wicketkeeping, COALESCE(v_settings.base_price, 50)
  )
  ON CONFLICT (auction_id, player_profile_id) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_player_id;

  -- Scale 1-10 ratings to 10-100 for auction engine compatibility
  v_bat := COALESCE(v_profile.batting_rating * 10, 70);
  v_bowl := COALESCE(v_profile.bowling_rating * 10, 70);
  v_field := COALESCE(v_profile.fielding_rating * 10, 75);
  v_wk := COALESCE(v_profile.wicketkeeping_rating * 10, CASE WHEN v_profile.wicketkeeping THEN 80 ELSE 35 END);
  v_overall := ROUND((v_bat + v_bowl + v_field) / 3.0);

  INSERT INTO public.player_ratings (
    player_id, auction_id, rated_by_user_id, batting, bowling, fielding, wicketkeeping, overall, rating_source
  )
  VALUES (
    v_player_id, v_reg.auction_id, v_profile.user_id, v_bat, v_bowl, v_field, v_wk, v_overall, 'self'
  )
  ON CONFLICT (player_id) DO NOTHING;

  INSERT INTO public.auction_players (auction_id, player_id, sort_order, status)
  VALUES (
    v_reg.auction_id,
    v_player_id,
    (SELECT COALESCE(MAX(sort_order), -1) + 1 FROM public.auction_players WHERE auction_id = v_reg.auction_id),
    'queued'
  )
  ON CONFLICT (auction_id, player_id) DO NOTHING;

  RETURN jsonb_build_object('ok', true, 'player_id', v_player_id);
END;
$$;

-- Enable Realtime on new tables
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.player_profiles;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.auction_player_registrations;
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;



-- ===== 003_player_performance_and_rankings.sql =====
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



-- ===== 004_player_photos_storage.sql =====
-- TURF PLATFORM - Supabase Storage Bucket & Policies for Player Photos
-- Bucket: player-photos (5 MB limit, JPG/JPEG/PNG/WEBP)

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'player-photos',
  'player-photos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

-- Allow anyone (public/authenticated) to view player photos
DROP POLICY IF EXISTS "player_photos_public_read" ON storage.objects;
CREATE POLICY "player_photos_public_read" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'player-photos');

-- Players can upload ONLY into their own folder: <auth.uid()>/...
DROP POLICY IF EXISTS "player_photos_insert_own" ON storage.objects;
CREATE POLICY "player_photos_insert_own" ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'player-photos'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Players can update ONLY their own photos
DROP POLICY IF EXISTS "player_photos_update_own" ON storage.objects;
CREATE POLICY "player_photos_update_own" ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'player-photos'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Players can delete ONLY their own photos
DROP POLICY IF EXISTS "player_photos_delete_own" ON storage.objects;
CREATE POLICY "player_photos_delete_own" ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'player-photos'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );



-- ===== 005_live_match_scoring.sql =====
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



-- ===== 006_captain_mobile_bidding.sql =====
-- TURF AUCTION - Mobile Captain Bidding Enhancements
-- Enforces strict bidding deadline, team-captain ownership, and host player-switching RPC.

CREATE OR REPLACE FUNCTION public.place_bid(
  p_auction_id UUID,
  p_auction_player_id UUID,
  p_team_id UUID,
  p_participant_id UUID,
  p_amount INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_auction public.auctions%ROWTYPE;
  v_settings public.auction_settings%ROWTYPE;
  v_ap public.auction_players%ROWTYPE;
  v_player public.players%ROWTYPE;
  v_team public.teams%ROWTYPE;
  v_participant public.auction_participants%ROWTYPE;
  v_current_squad_count INTEGER;
  v_min_required INTEGER;
  v_new_ends_at TIMESTAMPTZ;
BEGIN
  SELECT * INTO v_auction FROM public.auctions WHERE id = p_auction_id FOR UPDATE;
  IF NOT FOUND OR v_auction.status <> 'live' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Auction is not currently live.');
  END IF;

  -- Reject bids after the server-authoritative deadline
  IF v_auction.round_ends_at IS NOT NULL AND NOW() > v_auction.round_ends_at THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Bidding deadline has expired for this round.');
  END IF;

  SELECT * INTO v_settings FROM public.auction_settings WHERE auction_id = p_auction_id;
  SELECT * INTO v_ap FROM public.auction_players WHERE id = p_auction_player_id AND auction_id = p_auction_id FOR UPDATE;
  IF NOT FOUND OR v_ap.status <> 'active' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Player is not active for bidding (may already be sold).');
  END IF;

  SELECT * INTO v_player FROM public.players WHERE id = v_ap.player_id;
  SELECT * INTO v_team FROM public.teams WHERE id = p_team_id AND auction_id = p_auction_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Team not found in this auction.');
  END IF;

  SELECT * INTO v_participant FROM public.auction_participants WHERE id = p_participant_id AND auction_id = p_auction_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Participant not authorized in this auction.');
  END IF;

  -- Captain mode: only assigned team captains can bid, and only for their own team
  IF v_auction.bidding_mode = 'captain' THEN
    IF v_participant.role NOT IN ('captain', 'host') THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Only assigned team captains can place bids.');
    END IF;
    IF v_participant.role = 'captain' AND v_team.captain_participant_id <> p_participant_id THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Captains can only bid for their own assigned team.');
    END IF;
  END IF;

  IF v_ap.highest_bidder_team_id = p_team_id AND v_ap.current_bid > 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Your team already holds the highest bid.');
  END IF;

  v_min_required := CASE
    WHEN v_ap.current_bid = 0 THEN GREATEST(v_player.base_price, v_settings.base_price)
    ELSE v_ap.current_bid + v_settings.bid_increment
  END;

  IF p_amount < v_min_required THEN
    RETURN jsonb_build_object('ok', false, 'error', format('Minimum valid bid is %s credits.', v_min_required));
  END IF;

  SELECT COUNT(*) INTO v_current_squad_count FROM public.team_players WHERE team_id = p_team_id;
  IF v_current_squad_count >= v_settings.max_squad_size THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Team has reached maximum squad size.');
  END IF;

  IF v_team.remaining_budget < p_amount THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Insufficient team budget.');
  END IF;

  INSERT INTO public.bids (auction_id, auction_player_id, team_id, participant_id, amount)
  VALUES (p_auction_id, p_auction_player_id, p_team_id, p_participant_id, p_amount);

  v_new_ends_at := CASE
    WHEN v_settings.reset_timer_on_bid THEN NOW() + make_interval(secs => v_settings.timer_seconds)
    ELSE v_auction.round_ends_at
  END;

  UPDATE public.auction_players
  SET current_bid = p_amount,
      highest_bidder_team_id = p_team_id,
      highest_bidder_participant_id = p_participant_id
  WHERE id = p_auction_player_id;

  UPDATE public.auctions
  SET round_ends_at = v_new_ends_at,
      updated_at = NOW()
  WHERE id = p_auction_id;

  INSERT INTO public.auction_events (auction_id, actor_user_id, event_type, payload)
  VALUES (
    p_auction_id,
    v_participant.user_id,
    'BID_PLACED',
    jsonb_build_object('auction_player_id', p_auction_player_id, 'team_id', p_team_id, 'amount', p_amount)
  );

  RETURN jsonb_build_object('ok', true, 'amount', p_amount, 'round_ends_at', v_new_ends_at);
END;
$$;

CREATE OR REPLACE FUNCTION public.change_current_player(
  p_auction_id UUID,
  p_auction_player_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_auction public.auctions%ROWTYPE;
  v_settings public.auction_settings%ROWTYPE;
  v_target public.auction_players%ROWTYPE;
  v_ends_at TIMESTAMPTZ;
BEGIN
  IF NOT public.is_auction_host(p_auction_id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Only the host can change the active player.');
  END IF;

  SELECT * INTO v_auction FROM public.auctions WHERE id = p_auction_id FOR UPDATE;
  SELECT * INTO v_settings FROM public.auction_settings WHERE auction_id = p_auction_id;
  SELECT * INTO v_target FROM public.auction_players WHERE id = p_auction_player_id AND auction_id = p_auction_id FOR UPDATE;

  IF NOT FOUND OR v_target.status = 'sold' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Selected player is already sold or unavailable.');
  END IF;

  -- Return any currently active player without bids back to queued
  UPDATE public.auction_players
  SET status = 'queued', current_bid = 0, highest_bidder_team_id = NULL, highest_bidder_participant_id = NULL
  WHERE auction_id = p_auction_id AND status = 'active' AND id <> p_auction_player_id;

  v_ends_at := NOW() + make_interval(secs => COALESCE(v_settings.timer_seconds, 12));

  UPDATE public.auction_players
  SET status = 'active', current_bid = 0, highest_bidder_team_id = NULL, highest_bidder_participant_id = NULL
  WHERE id = p_auction_player_id;

  UPDATE public.auctions
  SET status = 'live',
      current_auction_player_id = p_auction_player_id,
      round_ends_at = v_ends_at,
      paused_remaining_ms = NULL,
      updated_at = NOW()
  WHERE id = p_auction_id;

  RETURN jsonb_build_object('ok', true, 'current_auction_player_id', p_auction_player_id, 'round_ends_at', v_ends_at);
END;
$$;



-- ===== 007_captain_qr_registration.sql =====
-- TURF AUCTION - QR Code Captain Registration System
-- Adds hard-to-guess join_token on auctions and captain approval fields on auction_participants.

ALTER TABLE public.auctions
  ADD COLUMN IF NOT EXISTS join_token TEXT UNIQUE;

ALTER TABLE public.auction_participants
  ADD COLUMN IF NOT EXISTS mobile TEXT,
  ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'approved'
    CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  ADD COLUMN IF NOT EXISTS requested_team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_auctions_join_token ON public.auctions(join_token);

-- Prevent a viewer/player from elevating themselves to approved captain without host approval
DROP POLICY IF EXISTS "participants_update_self_or_host" ON public.auction_participants;
CREATE POLICY "participants_update_host_only_for_approval" ON public.auction_participants
  FOR UPDATE USING (
    public.is_auction_host(auction_id)
    OR (
      user_id = public.current_app_user_id()
      AND role = 'player'
      AND approval_status = 'pending'
    )
  );



-- ===== 008_player_auction_base_price.sql =====
-- Add player-managed auction base price to player_profiles
ALTER TABLE public.player_profiles
  ADD COLUMN IF NOT EXISTS auction_base_price INTEGER
  CHECK (auction_base_price IS NULL OR auction_base_price > 0);

-- Ensure players can only update their own profile (including auction_base_price).
-- Auction hosts may read player_profiles but cannot modify permanent player prices.
ALTER TABLE public.player_profiles ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'player_profiles'
      AND policyname = 'player_profiles_update_own_only'
  ) THEN
    CREATE POLICY player_profiles_update_own_only
      ON public.player_profiles
      FOR UPDATE
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;


