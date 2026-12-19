export type MatchFormat = 'Turf 6s' | 'Box Cricket' | 'Turf T10' | 'T20' | 'Custom';
export type TossDecision = 'bat' | 'bowl';
export type MatchStatus = 'setup' | 'live' | 'innings_break' | 'completed';
export type MatchAccessRole = 'host' | 'scorer' | 'viewer';
export type ExtraType = 'wide' | 'noball' | 'bye' | 'legbye' | 'penalty';
export type WicketType = 'Bowled' | 'Caught' | 'LBW' | 'Run Out' | 'Stumped' | 'Hit Wicket';

export interface MatchRecord {
  id: string;
  auction_id: string;
  room_code: string;
  match_name: string;
  format: MatchFormat;
  overs_per_innings: number;
  players_per_team: number;
  team1_id: string;
  team2_id: string;
  toss_winner_team_id: string | null;
  toss_decision: TossDecision;
  status: MatchStatus;
  current_innings_number: 1 | 2;
  host_user_id: string;
  results_confirmed: boolean;
  created_at: string;
  updated_at: string;
}

export interface MatchScorer {
  id: string;
  match_id: string;
  user_id: string | null;
  display_name: string;
  role: MatchAccessRole;
}

export interface MatchInnings {
  id: string;
  match_id: string;
  innings_number: 1 | 2;
  batting_team_id: string;
  bowling_team_id: string;
  total_runs: number;
  total_wickets: number;
  legal_balls: number;
  extras_wides: number;
  extras_no_balls: number;
  extras_byes: number;
  extras_leg_byes: number;
  extras_penalty: number;
  target_runs: number | null;
  opening_striker_id: string | null;
  opening_non_striker_id: string | null;
  opening_bowler_id: string | null;
  striker_player_id: string | null;
  non_striker_player_id: string | null;
  current_bowler_player_id: string | null;
  needs_next_bowler: boolean;
  is_completed: boolean;
}

export interface MatchBattingStat {
  innings_id: string;
  player_id: string;
  runs: number;
  balls_faced: number;
  fours: number;
  sixes: number;
  is_out: boolean;
  dismissal_type: string | null;
  dismissed_by_bowler_id: string | null;
}

export interface MatchBowlingStat {
  innings_id: string;
  player_id: string;
  legal_balls: number;
  maidens: number;
  runs_conceded: number;
  wickets: number;
}

export interface MatchScoringEvent {
  id: string;
  match_id: string;
  innings_id: string;
  sequence_no: number;
  over_number: number;
  ball_in_over: number;
  striker_id: string | null;
  non_striker_id: string | null;
  bowler_id: string | null;
  runs_off_bat: number;
  extra_type: ExtraType | null;
  extra_runs: number;
  is_legal_delivery: boolean;
  is_wicket: boolean;
  wicket_type: WicketType | null;
  outgoing_player_id: string | null;
  incoming_player_id: string | null;
  recorded_by: string;
  edited_by: string | null;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface MatchCommentary {
  id: string;
  match_id: string;
  innings_number: 1 | 2;
  event_id: string | null;
  over_ball: string;
  text: string;
  is_manual: boolean;
  created_by: string;
  created_at: string;
}

export interface MatchResult {
  match_id: string;
  winner_team_id: string | null;
  winning_margin: string;
  top_scorer_player_id: string | null;
  top_bowler_player_id: string | null;
  mom_player_id: string | null;
  total_fours: number;
  total_sixes: number;
  summary_text: string;
  confirmed_by: string | null;
  confirmed_at: string | null;
}

export interface MatchBundle {
  match: MatchRecord;
  scorers: MatchScorer[];
  innings: MatchInnings[];
  batting_stats: MatchBattingStat[];
  bowling_stats: MatchBowlingStat[];
  events: MatchScoringEvent[];
  commentary: MatchCommentary[];
  result: MatchResult | null;
}

export interface CreateMatchConfig {
  match_name: string;
  format: MatchFormat;
  overs_per_innings: number;
  players_per_team: number;
  team1_id: string;
  team2_id: string;
  toss_winner_team_id: string;
  toss_decision: TossDecision;
  opening_striker_id: string;
  opening_non_striker_id: string;
  opening_bowler_id: string;
}

export interface DeliveryInput {
  runs_off_bat: number;
  extra_type: ExtraType | null;
  extra_runs?: number;
  is_wicket?: boolean;
  wicket_type?: WicketType | null;
  outgoing_player_id?: string | null;
  incoming_player_id?: string | null;
}

