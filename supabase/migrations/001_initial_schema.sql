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

