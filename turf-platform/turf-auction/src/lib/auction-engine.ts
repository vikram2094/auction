import type {
  AuctionBundle,
  AuctionPlayer,
  PlayerWithDetails,
  TeamWithSquad,
} from '@/types/auction';

export function uid(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function enrichPlayers(bundle: AuctionBundle): PlayerWithDetails[] {
  const ratingMap = new Map(bundle.ratings.map((r) => [r.player_id, r]));
  const apMap = new Map(bundle.auction_players.map((ap) => [ap.player_id, ap]));
  return bundle.players.map((p) => ({
    ...p,
    rating: ratingMap.get(p.id) ?? null,
    auction_player: apMap.get(p.id) ?? null,
  }));
}

export function enrichTeams(bundle: AuctionBundle): TeamWithSquad[] {
  const players = enrichPlayers(bundle);
  const playerMap = new Map(players.map((p) => [p.id, p]));
  const partMap = new Map(bundle.participants.map((pt) => [pt.id, pt]));

  return bundle.teams.map((team) => {
    const tPlayers = bundle.team_players
      .filter((tp) => tp.team_id === team.id)
      .map((tp) => ({
        team_player: tp,
        player: playerMap.get(tp.player_id)!,
      }))
      .filter((entry) => Boolean(entry.player));

    const total_spent = tPlayers.reduce((sum, entry) => sum + entry.team_player.purchase_price, 0);
    const rated = tPlayers.filter((e) => e.player.rating?.overall != null);
    const avg_rating =
      rated.length > 0
        ? Math.round(rated.reduce((s, e) => s + (e.player.rating?.overall ?? 0), 0) / rated.length)
        : 0;

    return {
      ...team,
      players: tPlayers,
      captain: team.captain_participant_id ? partMap.get(team.captain_participant_id) ?? null : null,
      total_spent,
      avg_rating,
    };
  });
}

export function orderAuctionPlayers(bundle: AuctionBundle): AuctionPlayer[] {
  const ratingMap = new Map(bundle.ratings.map((r) => [r.player_id, r.overall ?? 50]));
  const list = [...bundle.auction_players];
  const order = bundle.settings.selection_order;

  if (order === 'rating_desc') {
    list.sort((a, b) => (ratingMap.get(b.player_id) ?? 50) - (ratingMap.get(a.player_id) ?? 50));
  } else if (order === 'rating_asc') {
    list.sort((a, b) => (ratingMap.get(a.player_id) ?? 50) - (ratingMap.get(b.player_id) ?? 50));
  } else if (order === 'random') {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
  } else {
    list.sort((a, b) => a.sort_order - b.sort_order);
  }

  return list.map((ap, idx) => ({ ...ap, sort_order: idx }));
}

export function validateBid(
  bundle: AuctionBundle,
  teamId: string,
  participantId: string,
  amount: number
): { ok: true } | { ok: false; error: string } {
  if (bundle.auction.status !== 'live') {
    return { ok: false, error: 'Auction is not live.' };
  }
  if (bundle.auction.round_ends_at && Date.now() > new Date(bundle.auction.round_ends_at).getTime()) {
    return { ok: false, error: 'Bidding deadline has expired for this player.' };
  }
  const activeAp = bundle.auction_players.find(
    (ap) => ap.id === bundle.auction.current_auction_player_id && ap.status === 'active'
  );
  if (!activeAp) {
    return { ok: false, error: 'No active player on the block.' };
  }
  const player = bundle.players.find((p) => p.id === activeAp.player_id);
  const team = bundle.teams.find((t) => t.id === teamId);
  const participant = bundle.participants.find((pt) => pt.id === participantId);

  if (!player || !team) {
    return { ok: false, error: 'Invalid team or player.' };
  }
  if (!participant) {
    return { ok: false, error: 'You are not registered in this auction.' };
  }
  if (bundle.auction.bidding_mode === 'captain') {
    if (participant.role !== 'captain' && participant.role !== 'host') {
      return { ok: false, error: 'Only team captains can bid in Captain Mode.' };
    }
    if (participant.role === 'captain' && team.captain_participant_id !== participant.id) {
      return { ok: false, error: 'You can only bid for your own assigned team.' };
    }
  }
  if (activeAp.highest_bidder_team_id === teamId && activeAp.current_bid > 0) {
    return { ok: false, error: `${team.name} already holds the highest bid.` };
  }

  const minRequired =
    activeAp.current_bid === 0
      ? player.base_price
      : activeAp.current_bid + bundle.settings.bid_increment;

  if (amount < minRequired) {
    return { ok: false, error: `Minimum bid is ${minRequired} credits.` };
  }

  const squadCount = bundle.team_players.filter((tp) => tp.team_id === teamId).length;
  if (squadCount >= bundle.settings.max_squad_size) {
    return { ok: false, error: `${team.name} has reached max squad size (${bundle.settings.max_squad_size}).` };
  }

  if (team.remaining_budget < amount) {
    return { ok: false, error: `${team.name} only has ${team.remaining_budget} credits remaining.` };
  }

  return { ok: true };
}

/**
 * MODE 3: AUTOMATIC TEAM SELECTION
 * Distributes players across teams using overall rating + controlled randomization
 * to create balanced squads in seconds.
 */
export function runAutoTeamSelection(bundle: AuctionBundle): AuctionBundle {
  const now = new Date().toISOString();
  const ratingMap = new Map(bundle.ratings.map((r) => [r.player_id, r.overall ?? 60]));
  const teams = bundle.teams.map((t) => ({
    ...t,
    remaining_budget: t.starting_budget,
  }));
  const teamCount = teams.length;
  if (teamCount === 0) return bundle;

  // Sort players by rating descending with slight random jitter (+/- 4) for fun variety
  const sortedPlayers = [...bundle.players].sort((a, b) => {
    const rA = (ratingMap.get(a.id) ?? 60) + (Math.random() * 8 - 4);
    const rB = (ratingMap.get(b.id) ?? 60) + (Math.random() * 8 - 4);
    return rB - rA;
  });

  const newTeamPlayers: AuctionBundle['team_players'] = [];
  const teamTotals = new Array(teamCount).fill(0);
  const teamCounts = new Array(teamCount).fill(0);

  sortedPlayers.forEach((player) => {
    // Pick team with lowest squad count, breaking ties by lowest total rating sum
    let bestIdx = 0;
    for (let i = 1; i < teamCount; i++) {
      if (
        teamCounts[i] < teamCounts[bestIdx] ||
        (teamCounts[i] === teamCounts[bestIdx] && teamTotals[i] < teamTotals[bestIdx])
      ) {
        bestIdx = i;
      }
    }

    const team = teams[bestIdx];
    if (teamCounts[bestIdx] >= bundle.settings.max_squad_size) return;

    const price = Math.min(player.base_price, team.remaining_budget);
    team.remaining_budget = Math.max(0, team.remaining_budget - price);
    teamCounts[bestIdx] += 1;
    teamTotals[bestIdx] += ratingMap.get(player.id) ?? 60;

    newTeamPlayers.push({
      id: uid('tp'),
      auction_id: bundle.auction.id,
      team_id: team.id,
      player_id: player.id,
      purchase_price: price,
      acquired_via: 'auto',
      created_at: now,
    });
  });

  const soldPlayerMap = new Map(newTeamPlayers.map((tp) => [tp.player_id, tp]));
  const updatedAuctionPlayers = bundle.auction_players.map((ap) => {
    const tp = soldPlayerMap.get(ap.player_id);
    if (!tp) return { ...ap, status: 'unsold' as const };
    return {
      ...ap,
      status: 'sold' as const,
      current_bid: tp.purchase_price,
      sold_price: tp.purchase_price,
      sold_to_team_id: tp.team_id,
      highest_bidder_team_id: tp.team_id,
      sold_at: now,
    };
  });

  return {
    ...bundle,
    auction: {
      ...bundle.auction,
      status: 'completed',
      current_auction_player_id: null,
      round_ends_at: null,
      updated_at: now,
    },
    teams,
    team_players: newTeamPlayers,
    auction_players: updatedAuctionPlayers,
    events: [
      {
        id: uid('ev'),
        auction_id: bundle.auction.id,
        actor_user_id: bundle.auction.host_user_id,
        event_type: 'AUTO_TEAM_SELECTION',
        payload: { assigned_count: newTeamPlayers.length },
        created_at: now,
      },
      ...bundle.events,
    ],
  };
}

