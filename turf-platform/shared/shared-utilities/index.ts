import type {
  PlayerMatchStatistic,
  PlayerPerformanceSummary,
  PlayerProfileRecord,
  PlayerRankingEntry,
} from '../database-types';

export function computePlayerPerformance(
  profileId: string,
  matches: PlayerMatchStatistic[]
): PlayerPerformanceSummary {
  const mine = matches.filter((m) => m.player_profile_id === profileId);
  const matches_played = mine.length;
  const total_runs = mine.reduce((s, m) => s + m.runs_scored, 0);
  const total_balls_faced = mine.reduce((s, m) => s + m.balls_faced, 0);
  const total_wickets = mine.reduce((s, m) => s + m.wickets_taken, 0);
  const total_overs_bowled = Number(mine.reduce((s, m) => s + m.overs_bowled, 0).toFixed(1));
  const total_runs_conceded = mine.reduce((s, m) => s + m.runs_conceded, 0);
  const total_catches = mine.reduce((s, m) => s + m.catches, 0);
  const total_run_outs = mine.reduce((s, m) => s + m.run_outs, 0);
  const mom_awards = mine.filter((m) => m.is_mom).length;

  const strike_rate =
    total_balls_faced > 0 ? Number(((total_runs / total_balls_faced) * 100).toFixed(2)) : 0;
  const economy_rate =
    total_overs_bowled > 0 ? Number((total_runs_conceded / total_overs_bowled).toFixed(2)) : 0;
  const batting_average =
    matches_played > 0 ? Number((total_runs / matches_played).toFixed(2)) : 0;

  const performance_score =
    total_runs + total_wickets * 25 + total_catches * 10 + total_run_outs * 12 + mom_awards * 40;

  return {
    player_profile_id: profileId,
    matches_played,
    total_runs,
    total_balls_faced,
    total_wickets,
    total_overs_bowled,
    total_runs_conceded,
    total_catches,
    total_run_outs,
    mom_awards,
    strike_rate,
    economy_rate,
    batting_average,
    performance_score,
  };
}

export function computeRankings(
  profiles: PlayerProfileRecord[],
  matches: PlayerMatchStatistic[]
): PlayerRankingEntry[] {
  const scored = profiles
    .map((p) => {
      const perf = computePlayerPerformance(p.id, matches);
      const tier: PlayerRankingEntry['tier'] =
        perf.performance_score >= 600
          ? 'Icon'
          : perf.performance_score >= 300
            ? 'Pro'
            : perf.performance_score >= 120
              ? 'Starter'
              : 'Challenger';
      return {
        player_profile_id: p.id,
        ranking_points: perf.performance_score,
        tier,
      };
    })
    .sort((a, b) => b.ranking_points - a.ranking_points);

  return scored.map((item, idx) => ({
    ...item,
    rank_position: idx + 1,
  }));
}

export function createSampleMatchStats(): PlayerMatchStatistic[] {
  return [];
}

