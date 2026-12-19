-- 011: Allow deleting registered players from Turf Auction without restoring on refresh

ALTER TABLE public.player_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "player_profiles_delete_open" ON public.player_profiles;
CREATE POLICY "player_profiles_delete_open"
  ON public.player_profiles
  FOR DELETE
  TO anon, authenticated
  USING (true);

GRANT DELETE ON public.player_profiles TO anon, authenticated;

