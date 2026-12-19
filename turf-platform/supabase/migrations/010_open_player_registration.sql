-- 010: Allow direct player registration without requiring login

-- 1. Allow guest players (no Supabase Auth login) to register in player_profiles
ALTER TABLE public.player_profiles
  ALTER COLUMN user_id DROP NOT NULL;

ALTER TABLE public.player_profiles
  DROP CONSTRAINT IF EXISTS player_profiles_user_id_fkey;

-- 2. Open registration RLS policies for Player Portal (anon + authenticated)
ALTER TABLE public.player_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "player_profiles_select_all_public" ON public.player_profiles;
CREATE POLICY "player_profiles_select_all_public"
  ON public.player_profiles
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "player_profiles_insert_open" ON public.player_profiles;
CREATE POLICY "player_profiles_insert_open"
  ON public.player_profiles
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "player_profiles_update_open" ON public.player_profiles;
CREATE POLICY "player_profiles_update_open"
  ON public.player_profiles
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- 3. Ensure player_profiles_public view includes auction_base_price and is readable by Turf Auction
DROP VIEW IF EXISTS public.player_profiles_public;
CREATE VIEW public.player_profiles_public AS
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
  auction_base_price,
  created_at,
  updated_at
FROM public.player_profiles;

GRANT SELECT ON public.player_profiles_public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.player_profiles TO anon, authenticated;

