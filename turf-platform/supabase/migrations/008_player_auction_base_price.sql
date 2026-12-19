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

