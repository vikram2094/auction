export type AuctionStatus = 'lobby' | 'live' | 'paused' | 'completed' | 'cancelled';
export type BiddingMode = 'captain' | 'everyone' | 'auto';
export type SelectionOrder = 'sequential' | 'random' | 'rating_desc' | 'rating_asc';
export type RatingMethod = 'host' | 'self' | 'disabled';
export type EveryoneAssignmentRule = 'highest_bidder_team' | 'balanced_auto' | 'host_assigns';
export type ParticipantRole = 'host' | 'captain' | 'player' | 'spectator';
export type PlayingStyle = 'Batsman' | 'Bowler' | 'All-Rounder' | 'Wicketkeeper';
export type AuctionPlayerStatus = 'queued' | 'active' | 'sold' | 'unsold' | 'skipped';

export interface AppUser {
  id: string;
  email?: string | null;
  display_name: string;
  avatar_url?: string | null;
  is_demo?: boolean;
}

export interface Auction {
  id: string;
  room_code: string;
  join_token?: string;
  match_name: string;
  host_user_id: string;
  status: AuctionStatus;
  bidding_mode: BiddingMode;
  current_auction_player_id: string | null;
  round_ends_at: string | null;
  paused_remaining_ms: number | null;
  created_at: string;
  updated_at: string;
}

export interface AuctionSettings {
  auction_id: string;
  player_count: number;
  team_count: number;
  starting_budget: number;
  base_price: number;
  bid_increment: number;
  timer_seconds: number;
  selection_order: SelectionOrder;
  rating_method: RatingMethod;
  self_rating_enabled: boolean;
  reset_timer_on_bid: boolean;
  min_squad_size: number;
  max_squad_size: number;
  everyone_assignment_rule: EveryoneAssignmentRule;
}

export interface Team {
  id: string;
  auction_id: string;
  name: string;
  short_name: string;
  color_hex: string;
  captain_participant_id: string | null;
  starting_budget: number;
  remaining_budget: number;
  created_at: string;
}

export interface AuctionParticipant {
  id: string;
  auction_id: string;
  user_id: string | null;
  guest_token: string | null;
  display_name: string;
  mobile?: string | null;
  role: ParticipantRole;
  team_id: string | null;
  requested_team_id?: string | null;
  approval_status?: 'pending' | 'approved' | 'rejected';
  is_ready: boolean;
  is_connected: boolean;
  last_seen_at: string;
  created_at: string;
}

export interface Player {
  id: string;
  auction_id: string;
  participant_id: string | null;
  player_profile_id?: string | null;
  name: string;
  avatar_url: string | null;
  playing_style: PlayingStyle;
  is_wicketkeeper: boolean;
  base_price: number;
  created_at: string;
}

export interface PlayerRating {
  id: string;
  player_id: string;
  auction_id: string;
  batting: number | null;
  bowling: number | null;
  fielding: number | null;
  wicketkeeping: number | null;
  overall: number | null;
  rating_source: 'host' | 'self' | 'auto';
  updated_at: string;
}

export interface AuctionPlayer {
  id: string;
  auction_id: string;
  player_id: string;
  sort_order: number;
  status: AuctionPlayerStatus;
  current_bid: number;
  highest_bidder_team_id: string | null;
  highest_bidder_participant_id: string | null;
  sold_price: number | null;
  sold_to_team_id: string | null;
  sold_at: string | null;
}

export interface Bid {
  id: string;
  auction_id: string;
  auction_player_id: string;
  team_id: string;
  participant_id: string;
  amount: number;
  created_at: string;
}

export interface TeamPlayer {
  id: string;
  auction_id: string;
  team_id: string;
  player_id: string;
  purchase_price: number;
  acquired_via: 'auction' | 'auto' | 'captain';
  created_at: string;
}

export interface AuctionEvent {
  id: string;
  auction_id: string;
  actor_user_id: string | null;
  event_type: string;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface PlayerWithDetails extends Player {
  rating: PlayerRating | null;
  auction_player: AuctionPlayer | null;
}

export interface TeamWithSquad extends Team {
  players: Array<{
    team_player: TeamPlayer;
    player: PlayerWithDetails;
  }>;
  captain?: AuctionParticipant | null;
  total_spent: number;
  avg_rating: number;
}

export interface AuctionBundle {
  auction: Auction;
  settings: AuctionSettings;
  teams: Team[];
  participants: AuctionParticipant[];
  players: Player[];
  ratings: PlayerRating[];
  auction_players: AuctionPlayer[];
  bids: Bid[];
  team_players: TeamPlayer[];
  events: AuctionEvent[];
}

export interface CreateAuctionInput {
  match_name: string;
  player_count: number;
  team_count: number;
  team_names: string[];
  starting_budget: number;
  base_price: number;
  bid_increment: number;
  timer_seconds: number;
  selection_order: SelectionOrder;
  rating_method: RatingMethod;
  self_rating_enabled: boolean;
  reset_timer_on_bid: boolean;
  min_squad_size: number;
  max_squad_size: number;
  bidding_mode: BiddingMode;
  everyone_assignment_rule: EveryoneAssignmentRule;
  host_name: string;
  include_sample_players?: boolean;
}

// ============================================================================
// PLAYER REGISTRATION PORTAL TYPES
// ============================================================================

export type PortalPlayingRole = 'Batsman' | 'Bowler' | 'All-rounder' | 'Wicketkeeper';
export type BattingStyle = 'Right-hand' | 'Left-hand';
export type BowlingStyle =
  | 'Right-arm fast'
  | 'Left-arm fast'
  | 'Right-arm medium'
  | 'Left-arm medium'
  | 'Right-arm spin'
  | 'Left-arm spin'
  | 'Not applicable';
export type PreferredPosition = 'Opening' | 'Top order' | 'Middle order' | 'Finisher';
export type PlayingExperience = 'Beginner' | 'Intermediate' | 'Advanced';
export type RegistrationStatus = 'requested' | 'imported' | 'withdrawn';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface PlayerProfileRecord {
  id: string;
  user_id: string;
  player_id: string;
  full_name: string;
  profile_photo: string | null;
  age: number | null;
  mobile: string;
  email: string | null;
  city: string;
  playing_role: PortalPlayingRole;
  batting_style: BattingStyle;
  bowling_style: BowlingStyle;
  preferred_position: PreferredPosition;
  wicketkeeping: boolean;
  experience: PlayingExperience;
  batting_rating: number | null;
  bowling_rating: number | null;
  fielding_rating: number | null;
  wicketkeeping_rating: number | null;
  auction_base_price?: number | null;
  created_at: string;
  updated_at: string;
}

export type PublicPlayerProfile = Omit<PlayerProfileRecord, 'mobile' | 'email'>;

export interface AuctionPlayerRegistration {
  id: string;
  auction_id: string;
  player_profile_id: string;
  registration_status: RegistrationStatus;
  approval_status: ApprovalStatus;
  registered_at: string;
}

export interface RegisterPlayerProfileInput {
  full_name: string;
  profile_photo: string | null;
  age: number | null;
  mobile: string;
  email: string | null;
  city: string;
  playing_role: PortalPlayingRole;
  batting_style: BattingStyle;
  bowling_style: BowlingStyle;
  preferred_position: PreferredPosition;
  wicketkeeping: boolean;
  experience: PlayingExperience;
  batting_rating: number | null;
  bowling_rating: number | null;
  fielding_rating: number | null;
  wicketkeeping_rating: number | null;
  auction_base_price?: number | null;
}

