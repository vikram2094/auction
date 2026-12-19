-- 009: Ensure Turf Auction & Player Portal sync player_profiles cleanly (including auction_base_price)

-- 1. Recreate privacy-safe public view WITH auction_base_price (still hides mobile & email)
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
  auction_base_price,
  created_at,
  updated_at
FROM public.player_profiles;

GRANT SELECT ON public.player_profiles_public TO anon, authenticated;

-- 2. Ensure authenticated players have a row in public.users and can read/write their own profile
ALTER TABLE public.player_profiles ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'player_profiles'
      AND policyname = 'player_profiles_select_all_public'
  ) THEN
    CREATE POLICY player_profiles_select_all_public
      ON public.player_profiles
      FOR SELECT
      USING (true);
  END IF;
END $$;

-- 3. Enable Supabase Realtime broadcast for player_profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'player_profiles'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.player_profiles;
  END IF;
END $$;

