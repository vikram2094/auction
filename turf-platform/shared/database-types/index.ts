// Shared Database Types for TURF PLATFORM (player-portal + turf-auction)

export type AuctionStatus = 'lobby' | 'live' | 'paused' | 'completed' | 'cancelled';
export type BiddingMode = 'captain' | 'everyone' | 'auto';
export type SelectionOrder = 'sequential' | 'random' | 'rating_desc' | 'rating_asc';
export type RatingMethod = 'host' | 'self' | 'disabled';
export type EveryoneAssignmentRule = 'highest_bidder_team' | 'balanced_auto' | 'host_assigns';
export type ParticipantRole = 'host' | 'captain' | 'player' | 'spectator';
export type PlayingStyle = 'Batsman' | 'Bowler' | 'All-Rounder' | 'Wicketkeeper';
export type AuctionPlayerStatus = 'queued' | 'active' | 'sold' | 'unsold' | 'skipped';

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
export type VerificationStatus = 'pending' | 'verified' | 'corrected';
export type RegistrationStatus = 'requested' | 'imported' | 'withdrawn';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface AppUser {
  id: string;
  email?: string | null;
  display_name: string;
  avatar_url?: string | null;
  is_demo?: boolean;
}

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

export interface PlayerMatchStatistic {
  id: string;
  player_profile_id: string;
  match_name: string;
  match_date: string;
  runs_scored: number;
  balls_faced: number;
  wickets_taken: number;
  overs_bowled: number;
  runs_conceded: number;
  catches: number;
  run_outs: number;
  is_mom: boolean;
  verification_status: VerificationStatus;
  verified_by?: string | null;
  created_at: string;
}

export interface PlayerPerformanceSummary {
  player_profile_id: string;
  matches_played: number;
  total_runs: number;
  total_balls_faced: number;
  total_wickets: number;
  total_overs_bowled: number;
  total_runs_conceded: number;
  total_catches: number;
  total_run_outs: number;
  mom_awards: number;
  strike_rate: number;
  economy_rate: number;
  batting_average: number;
  performance_score: number;
}

export interface PlayerRankingEntry {
  player_profile_id: string;
  rank_position: number;
  ranking_points: number;
  tier: 'Icon' | 'Pro' | 'Starter' | 'Challenger';
}

export interface AuctionPlayerRegistration {
  id: string;
  auction_id: string;
  player_profile_id: string;
  registration_status: RegistrationStatus;
  approval_status: ApprovalStatus;
  registered_at: string;
}

