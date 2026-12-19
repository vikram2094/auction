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
}> = [];

export function computeOverall(bat: number, bowl: number, field: number, wk: number, style: PlayingStyle): number {
  if (style === 'Batsman') return Math.round(bat * 0.6 + field * 0.25 + bowl * 0.15);
  if (style === 'Bowler') return Math.round(bowl * 0.6 + field * 0.25 + bat * 0.15);
  if (style === 'Wicketkeeper') return Math.round(bat * 0.45 + wk * 0.4 + field * 0.15);
  return Math.round(bat * 0.4 + bowl * 0.4 + field * 0.2);
}

export function buildSamplePlayers(): {
  players: Player[];
  ratings: PlayerRating[];
  auction_players: AuctionPlayer[];
} {
  return { players: [], ratings: [], auction_players: [] };
}

export function createInitialDemoAuctions(): Record<string, AuctionBundle> {
  return {};
}

export function generatePlayerId(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `TA-${num}`;
}

export function createInitialDemoProfiles(): PlayerProfileRecord[] {
  return [];
}

export function createInitialDemoRegistrations(): AuctionPlayerRegistration[] {
  return [];
}
