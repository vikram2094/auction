-- 012: Cross-device live auction room sync table for Vercel & Supabase mode
CREATE TABLE IF NOT EXISTS public.auction_room_states (
  room_code TEXT PRIMARY KEY,
  bundle JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.auction_room_states ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "auction_room_states_open_all" ON public.auction_room_states;
CREATE POLICY "auction_room_states_open_all"
  ON public.auction_room_states
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.auction_room_states TO anon, authenticated;

