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

