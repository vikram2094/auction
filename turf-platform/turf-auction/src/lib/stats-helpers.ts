import type { PlayerMatchStatistic, PlayerProfileRecord } from '../../../shared/database-types';

export interface ExtendedPlayerStats {
  matches: number;
  runs: number;
  ballsFaced: number;
  strikeRate: number;
  highestScore: number;
  overs: number;
  wickets: number;
  runsConceded: number;
  economyRate: number;
  bestBowling: string;
  catches: number;
  runOuts: number;
  stumpings: number;
  momAwards: number;
  verifiedMatches: number;
  pendingMatches: number;
}

export function computeExtendedStats(
  profileId: string,
  allMatches: PlayerMatchStatistic[]
): ExtendedPlayerStats {
  const mine = allMatches.filter((m) => m.player_profile_id === profileId);
  const matches = mine.length;
  const runs = mine.reduce((s, m) => s + m.runs_scored, 0);
  const ballsFaced = mine.reduce((s, m) => s + m.balls_faced, 0);
  const strikeRate = ballsFaced > 0 ? Number(((runs / ballsFaced) * 100).toFixed(1)) : 0;
  const highestScore = mine.reduce((max, m) => Math.max(max, m.runs_scored), 0);

  const overs = Number(mine.reduce((s, m) => s + m.overs_bowled, 0).toFixed(1));
  const wickets = mine.reduce((s, m) => s + m.wickets_taken, 0);
  const runsConceded = mine.reduce((s, m) => s + m.runs_conceded, 0);
  const economyRate = overs > 0 ? Number((runsConceded / overs).toFixed(2)) : 0;

  let bestW = -1;
  let bestR = 9999;
  for (const m of mine) {
    if (m.overs_bowled > 0 || m.wickets_taken > 0) {
      if (m.wickets_taken > bestW || (m.wickets_taken === bestW && m.runs_conceded < bestR)) {
        bestW = m.wickets_taken;
        bestR = m.runs_conceded;
      }
    }
  }
  const bestBowling = bestW >= 0 ? `${bestW}/${bestR}` : '—';

  const catches = mine.reduce((s, m) => s + m.catches, 0);
  const runOuts = mine.reduce((s, m) => s + m.run_outs, 0);
  const stumpings = mine.reduce(
    (s, m) => s + ((m as PlayerMatchStatistic & { stumpings?: number }).stumpings ?? 0),
    0
  );
  const momAwards = mine.filter((m) => m.is_mom).length;

  const verifiedMatches = mine.filter((m) => m.verification_status === 'verified').length;
  const pendingMatches = mine.filter((m) => m.verification_status === 'pending').length;

  return {
    matches,
    runs,
    ballsFaced,
    strikeRate,
    highestScore,
    overs,
    wickets,
    runsConceded,
    economyRate,
    bestBowling,
    catches,
    runOuts,
    stumpings,
    momAwards,
    verifiedMatches,
    pendingMatches,
  };
}

export function computeProfileOverallRating(profile: PlayerProfileRecord): number | null {
  const vals = [
    profile.batting_rating,
    profile.bowling_rating,
    profile.fielding_rating,
  ].filter((v): v is number => v != null);
  if (vals.length === 0) return null;
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  return Number(avg.toFixed(1));
}

