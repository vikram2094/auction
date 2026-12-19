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

