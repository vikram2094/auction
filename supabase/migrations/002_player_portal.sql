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

