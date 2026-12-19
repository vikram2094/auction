import type {
  AuctionBundle,
  AuctionPlayer,
  AuctionPlayerRegistration,
  Player,
  PlayerProfileRecord,
  PlayerRating,
  PlayingStyle,
} from '@/types/auction';

export const TEAM_PALETTE = [
  { color: '#10B981', name: 'Turf Titans', short: 'TTN' },
  { color: '#F59E0B', name: 'Gold Strikers', short: 'GST' },
  { color: '#3B82F6', name: 'Night Hawks', short: 'NHK' },
  { color: '#EF4444', name: 'Blaze XI', short: 'BLZ' },
  { color: '#A855F7', name: 'Royal Smashers', short: 'RSM' },
  { color: '#06B6D4', name: 'Neon Chargers', short: 'NCH' },
];

export const SAMPLE_FRIENDS: Array<{
  name: string;
  style: PlayingStyle;
  wk: boolean;
  bat: number;
  bowl: number;
  field: number;
  wkRate: number;
}> = [
  { name: 'Aarav Sharma', style: 'All-Rounder', wk: false, bat: 88, bowl: 82, field: 86, wkRate: 40 },
  { name: 'Rohan Verma', style: 'Batsman', wk: false, bat: 92, bowl: 45, field: 84, wkRate: 35 },
  { name: 'Kabir Nair', style: 'Bowler', wk: false, bat: 48, bowl: 91, field: 80, wkRate: 30 },
  { name: 'Vikram Patel', style: 'Wicketkeeper', wk: true, bat: 84, bowl: 30, field: 88, wkRate: 92 },
  { name: 'Siddharth Rao', style: 'All-Rounder', wk: false, bat: 81, bowl: 84, field: 85, wkRate: 42 },
  { name: 'Arjun Menon', style: 'Batsman', wk: false, bat: 86, bowl: 52, field: 79, wkRate: 30 },
  { name: 'Devansh Joshi', style: 'Bowler', wk: false, bat: 55, bowl: 88, field: 82, wkRate: 25 },
  { name: 'Pranav Kulkarni', style: 'All-Rounder', wk: false, bat: 78, bowl: 79, field: 84, wkRate: 45 },
  { name: 'Nikhil Gupta', style: 'Wicketkeeper', wk: true, bat: 76, bowl: 28, field: 81, wkRate: 86 },
  { name: 'Tanmay Deshmukh', style: 'Bowler', wk: false, bat: 44, bowl: 85, field: 77, wkRate: 20 },
  { name: 'Ishaan Kapoor', style: 'Batsman', wk: false, bat: 83, bowl: 40, field: 86, wkRate: 35 },
  { name: 'Karan Malhotra', style: 'All-Rounder', wk: false, bat: 75, bowl: 76, field: 80, wkRate: 38 },
];

export function computeOverall(bat: number, bowl: number, field: number, wk: number, style: PlayingStyle): number {
  if (style === 'Batsman') return Math.round(bat * 0.6 + field * 0.25 + bowl * 0.15);
  if (style === 'Bowler') return Math.round(bowl * 0.6 + field * 0.25 + bat * 0.15);
  if (style === 'Wicketkeeper') return Math.round(bat * 0.45 + wk * 0.4 + field * 0.15);
  return Math.round(bat * 0.4 + bowl * 0.4 + field * 0.2);
}

export function buildSamplePlayers(auctionId: string, basePrice: number, count = 12): {
  players: Player[];
  ratings: PlayerRating[];
  auction_players: AuctionPlayer[];
} {
  const now = new Date().toISOString();
  const slice = SAMPLE_FRIENDS.slice(0, Math.min(count, SAMPLE_FRIENDS.length));
  const players: Player[] = [];
  const ratings: PlayerRating[] = [];
  const auction_players: AuctionPlayer[] = [];

  slice.forEach((f, idx) => {
    const pid = `demo-player-${auctionId}-${idx + 1}`;
    const overall = computeOverall(f.bat, f.bowl, f.field, f.wkRate, f.style);
    players.push({
      id: pid,
      auction_id: auctionId,
      participant_id: null,
      name: f.name,
      avatar_url: null,
      playing_style: f.style,
      is_wicketkeeper: f.wk,
      base_price: basePrice,
      created_at: now,
    });
    ratings.push({
      id: `demo-rating-${auctionId}-${idx + 1}`,
      player_id: pid,
      auction_id: auctionId,
      batting: f.bat,
      bowling: f.bowl,
      fielding: f.field,
      wicketkeeping: f.wkRate,
      overall,
      rating_source: 'host',
      updated_at: now,
    });
    auction_players.push({
      id: `demo-ap-${auctionId}-${idx + 1}`,
      auction_id: auctionId,
      player_id: pid,
      sort_order: idx,
      status: 'queued',
      current_bid: 0,
      highest_bidder_team_id: null,
      highest_bidder_participant_id: null,
      sold_price: null,
      sold_to_team_id: null,
      sold_at: null,
    });
  });

  return { players, ratings, auction_players };
}

export function createInitialDemoAuctions(): Record<string, AuctionBundle> {
  const now = new Date().toISOString();

  // 1. Ready-to-play Lobby / Live Demo Auction: TURF24
  const a1Id = 'demo-auction-turf24';
  const a1Sample = buildSamplePlayers(a1Id, 50, 12);
  const t1Id = 'demo-team-1';
  const t2Id = 'demo-team-2';
  const t3Id = 'demo-team-3';
  const hostPId = 'demo-part-host-1';
  const cap2PId = 'demo-part-cap-2';
  const cap3PId = 'demo-part-cap-3';

  const turf24: AuctionBundle = {
    auction: {
      id: a1Id,
      room_code: 'TURF24',
      match_name: 'Sunday Night Turf Premier',
      host_user_id: 'demo-user-host',
      status: 'lobby',
      bidding_mode: 'captain',
      current_auction_player_id: null,
      round_ends_at: null,
      paused_remaining_ms: null,
      created_at: now,
      updated_at: now,
    },
    settings: {
      auction_id: a1Id,
      player_count: 12,
      team_count: 3,
      starting_budget: 1000,
      base_price: 50,
      bid_increment: 10,
      timer_seconds: 12,
      selection_order: 'rating_desc',
      rating_method: 'host',
      self_rating_enabled: true,
      reset_timer_on_bid: true,
      min_squad_size: 3,
      max_squad_size: 6,
      everyone_assignment_rule: 'highest_bidder_team',
    },
    teams: [
      {
        id: t1Id,
        auction_id: a1Id,
        name: 'Turf Titans',
        short_name: 'TTN',
        color_hex: '#10B981',
        captain_participant_id: hostPId,
        starting_budget: 1000,
        remaining_budget: 1000,
        created_at: now,
      },
      {
        id: t2Id,
        auction_id: a1Id,
        name: 'Gold Strikers',
        short_name: 'GST',
        color_hex: '#F59E0B',
        captain_participant_id: cap2PId,
        starting_budget: 1000,
        remaining_budget: 1000,
        created_at: now,
      },
      {
        id: t3Id,
        auction_id: a1Id,
        name: 'Night Hawks',
        short_name: 'NHK',
        color_hex: '#3B82F6',
        captain_participant_id: cap3PId,
        starting_budget: 1000,
        remaining_budget: 1000,
        created_at: now,
      },
    ],
    participants: [
      {
        id: hostPId,
        auction_id: a1Id,
        user_id: 'demo-user-host',
        guest_token: 'demo-host-token',
        display_name: 'You (Host & Captain)',
        role: 'host',
        team_id: t1Id,
        is_ready: true,
        is_connected: true,
        last_seen_at: now,
        created_at: now,
      },
      {
        id: cap2PId,
        auction_id: a1Id,
        user_id: 'demo-user-cap2',
        guest_token: 'demo-cap2',
        display_name: 'Rohan (Captain)',
        role: 'captain',
        team_id: t2Id,
        is_ready: true,
        is_connected: true,
        last_seen_at: now,
        created_at: now,
      },
      {
        id: cap3PId,
        auction_id: a1Id,
        user_id: 'demo-user-cap3',
        guest_token: 'demo-cap3',
        display_name: 'Kabir (Captain)',
        role: 'captain',
        team_id: t3Id,
        is_ready: true,
        is_connected: true,
        last_seen_at: now,
        created_at: now,
      },
    ],
    players: a1Sample.players,
    ratings: a1Sample.ratings,
    auction_players: a1Sample.auction_players,
    bids: [],
    team_players: [],
    events: [
      {
        id: 'demo-ev-1',
        auction_id: a1Id,
        actor_user_id: 'demo-user-host',
        event_type: 'AUCTION_CREATED',
        payload: { match_name: 'Sunday Night Turf Premier' },
        created_at: now,
      },
    ],
  };

  // 2. Completed Previous Auction: CUP99
  const a2Id = 'demo-auction-cup99';
  const a2Sample = buildSamplePlayers(a2Id, 50, 8);
  const cTeam1 = 'demo-cup-t1';
  const cTeam2 = 'demo-cup-t2';
  const cTeamPlayers = a2Sample.players.slice(0, 7).map((p, idx) => ({
    id: `demo-ctp-${idx}`,
    auction_id: a2Id,
    team_id: idx % 2 === 0 ? cTeam1 : cTeam2,
    player_id: p.id,
    purchase_price: 110 + idx * 35,
    acquired_via: 'auction' as const,
    created_at: now,
  }));
  const cAuctionPlayers = a2Sample.auction_players.map((ap, idx) => {
    if (idx < 7) {
      const price = 110 + idx * 35;
      const tid = idx % 2 === 0 ? cTeam1 : cTeam2;
      return {
        ...ap,
        status: 'sold' as const,
        current_bid: price,
        highest_bidder_team_id: tid,
        sold_price: price,
        sold_to_team_id: tid,
        sold_at: now,
      };
    }
    return { ...ap, status: 'unsold' as const };
  });

  const t1Spent = cTeamPlayers.filter((tp) => tp.team_id === cTeam1).reduce((s, tp) => s + tp.purchase_price, 0);
  const t2Spent = cTeamPlayers.filter((tp) => tp.team_id === cTeam2).reduce((s, tp) => s + tp.purchase_price, 0);

  const cup99: AuctionBundle = {
    auction: {
      id: a2Id,
      room_code: 'CUP99',
      match_name: 'Friday Floodlight Cup',
      host_user_id: 'demo-user-host',
      status: 'completed',
      bidding_mode: 'captain',
      current_auction_player_id: null,
      round_ends_at: null,
      paused_remaining_ms: null,
      created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
      updated_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    settings: {
      auction_id: a2Id,
      player_count: 8,
      team_count: 2,
      starting_budget: 1000,
      base_price: 50,
      bid_increment: 10,
      timer_seconds: 10,
      selection_order: 'rating_desc',
      rating_method: 'host',
      self_rating_enabled: false,
      reset_timer_on_bid: true,
      min_squad_size: 3,
      max_squad_size: 6,
      everyone_assignment_rule: 'highest_bidder_team',
    },
    teams: [
      {
        id: cTeam1,
        auction_id: a2Id,
        name: 'Blaze XI',
        short_name: 'BLZ',
        color_hex: '#EF4444',
        captain_participant_id: null,
        starting_budget: 1000,
        remaining_budget: 1000 - t1Spent,
        created_at: now,
      },
      {
        id: cTeam2,
        auction_id: a2Id,
        name: 'Turf Titans',
        short_name: 'TTN',
        color_hex: '#10B981',
        captain_participant_id: null,
        starting_budget: 1000,
        remaining_budget: 1000 - t2Spent,
        created_at: now,
      },
    ],
    participants: [],
    players: a2Sample.players,
    ratings: a2Sample.ratings,
    auction_players: cAuctionPlayers,
    bids: [],
    team_players: cTeamPlayers,
    events: [],
  };

  return {
    TURF24: turf24,
    CUP99: cup99,
  };
}

export function generatePlayerId(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `TA-${num}`;
}

export function createInitialDemoProfiles(): PlayerProfileRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'prof-demo-1',
      user_id: 'demo-user-p1',
      player_id: 'TA-1042',
      full_name: 'Rishabh Kulkarni',
      profile_photo: null,
      age: 25,
      mobile: '+91 98201 11223',
      email: 'rishabh@turf.local',
      city: 'Pune',
      playing_role: 'All-rounder',
      batting_style: 'Left-hand',
      bowling_style: 'Left-arm spin',
      preferred_position: 'Middle order',
      wicketkeeping: false,
      experience: 'Advanced',
      batting_rating: 8,
      bowling_rating: 8,
      fielding_rating: 9,
      wicketkeeping_rating: 3,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'prof-demo-2',
      user_id: 'demo-user-p2',
      player_id: 'TA-2088',
      full_name: 'Aditya Deshpande',
      profile_photo: null,
      age: 23,
      mobile: '+91 98202 33445',
      email: 'aditya@turf.local',
      city: 'Mumbai',
      playing_role: 'Batsman',
      batting_style: 'Right-hand',
      bowling_style: 'Not applicable',
      preferred_position: 'Opening',
      wicketkeeping: false,
      experience: 'Advanced',
      batting_rating: 9,
      bowling_rating: 3,
      fielding_rating: 8,
      wicketkeeping_rating: 2,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'prof-demo-3',
      user_id: 'demo-user-p3',
      player_id: 'TA-3150',
      full_name: 'Sameer Qureshi',
      profile_photo: null,
      age: 27,
      mobile: '+91 98203 55667',
      email: 'sameer@turf.local',
      city: 'Bengaluru',
      playing_role: 'Bowler',
      batting_style: 'Right-hand',
      bowling_style: 'Right-arm fast',
      preferred_position: 'Finisher',
      wicketkeeping: false,
      experience: 'Intermediate',
      batting_rating: 5,
      bowling_rating: 9,
      fielding_rating: 7,
      wicketkeeping_rating: 2,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'prof-demo-4',
      user_id: 'demo-user-p4',
      player_id: 'TA-4412',
      full_name: 'Yashwant Nair',
      profile_photo: null,
      age: 24,
      mobile: '+91 98204 77889',
      email: 'yashwant@turf.local',
      city: 'Pune',
      playing_role: 'Wicketkeeper',
      batting_style: 'Right-hand',
      bowling_style: 'Not applicable',
      preferred_position: 'Top order',
      wicketkeeping: true,
      experience: 'Advanced',
      batting_rating: 8,
      bowling_rating: 2,
      fielding_rating: 8,
      wicketkeeping_rating: 9,
      created_at: now,
      updated_at: now,
    },
  ];
}

export function createInitialDemoRegistrations(): AuctionPlayerRegistration[] {
  return [
    {
      id: 'reg-demo-1',
      auction_id: 'demo-auction-turf24',
      player_profile_id: 'prof-demo-1',
      registration_status: 'requested',
      approval_status: 'pending',
      registered_at: new Date().toISOString(),
    },
  ];
}

