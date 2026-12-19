import type { Player, Team } from '@/types/auction';
import type {
  MatchBattingStat,
  MatchBowlingStat,
  MatchInnings,
  MatchRecord,
  MatchResult,
  MatchScoringEvent,
} from '@/types/match';

export function formatOvers(legalBalls: number): string {
  const overs = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return `${overs}.${balls}`;
}

export function computeRunRate(runs: number, legalBalls: number): string {
  if (legalBalls <= 0) return '0.00';
  return ((runs / legalBalls) * 6).toFixed(2);
}

export function computeRequiredRunRate(
  targetRuns: number | null,
  currentRuns: number,
  oversPerInnings: number,
  legalBalls: number
): string | null {
  if (targetRuns == null) return null;
  const remainingRuns = Math.max(0, targetRuns - currentRuns);
  const remainingBalls = Math.max(0, oversPerInnings * 6 - legalBalls);
  if (remainingBalls <= 0) return remainingRuns > 0 ? '—' : '0.00';
  return ((remainingRuns / remainingBalls) * 6).toFixed(2);
}

export function generateBallCommentary(
  overBall: string,
  ev: Pick<
    MatchScoringEvent,
    'runs_off_bat' | 'extra_type' | 'extra_runs' | 'is_wicket' | 'wicket_type'
  >,
  strikerName: string,
  bowlerName: string,
  outgoingName?: string
): string {
  if (ev.is_wicket) {
    const who = outgoingName || strikerName;
    return `${overBall} – WICKET! ${who} is out (${ev.wicket_type || 'Out'}) off ${bowlerName}!`;
  }
  if (ev.extra_type === 'wide') {
    const total = 1 + ev.extra_runs;
    return `${overBall} – Wide ball by ${bowlerName}${total > 1 ? ` (+${total} extras)` : ''}.`;
  }
  if (ev.extra_type === 'noball') {
    return `${overBall} – NO BALL! Free hit coming up${ev.runs_off_bat > 0 ? ` and ${ev.runs_off_bat} off the bat` : ''}.`;
  }
  if (ev.extra_type === 'bye') {
    return `${overBall} – ${ev.extra_runs} Bye${ev.extra_runs === 1 ? '' : 's'} taken.`;
  }
  if (ev.extra_type === 'legbye') {
    return `${overBall} – ${ev.extra_runs} Leg bye${ev.extra_runs === 1 ? '' : 's'} taken.`;
  }
  if (ev.extra_type === 'penalty') {
    return `${overBall} – ${ev.extra_runs} Penalty runs awarded.`;
  }
  if (ev.runs_off_bat === 6) {
    return `${overBall} – SIX! Massive hit by ${strikerName} off ${bowlerName}!`;
  }
  if (ev.runs_off_bat === 4) {
    return `${overBall} – FOUR! Crisp boundary by ${strikerName}.`;
  }
  if (ev.runs_off_bat === 0) {
    return `${overBall} – Dot ball. Tight delivery from ${bowlerName}.`;
  }
  if (ev.runs_off_bat === 1) {
    return `${overBall} – Single taken by ${strikerName}.`;
  }
  return `${overBall} – ${ev.runs_off_bat} runs scored by ${strikerName}.`;
}

export function recalculateInnings(
  baseInnings: MatchInnings,
  allEvents: MatchScoringEvent[],
  oversPerInnings: number,
  playersPerTeam: number
): {
  innings: MatchInnings;
  battingStats: MatchBattingStat[];
  bowlingStats: MatchBowlingStat[];
} {
  const activeEvents = allEvents
    .filter((e) => e.innings_id === baseInnings.id && !e.is_deleted)
    .sort((a, b) => a.sequence_no - b.sequence_no);

  let totalRuns = 0;
  let totalWickets = 0;
  let legalBalls = 0;
  let wides = 0;
  let noBalls = 0;
  let byes = 0;
  let legByes = 0;
  let penalty = 0;

  let striker = baseInnings.opening_striker_id;
  let nonStriker = baseInnings.opening_non_striker_id;
  let currentBowler = baseInnings.opening_bowler_id;
  let needsNextBowler = false;

  const batMap = new Map<string, MatchBattingStat>();
  const bowlMap = new Map<string, MatchBowlingStat>();
  const overRunsByBowler = new Map<number, { bowlerId: string; runs: number; legalBalls: number }>();

  const ensureBatter = (pid: string | null) => {
    if (!pid) return null;
    if (!batMap.has(pid)) {
      batMap.set(pid, {
        innings_id: baseInnings.id,
        player_id: pid,
        runs: 0,
        balls_faced: 0,
        fours: 0,
        sixes: 0,
        is_out: false,
        dismissal_type: null,
        dismissed_by_bowler_id: null,
      });
    }
    return batMap.get(pid)!;
  };

  const ensureBowler = (pid: string | null) => {
    if (!pid) return null;
    if (!bowlMap.has(pid)) {
      bowlMap.set(pid, {
        innings_id: baseInnings.id,
        player_id: pid,
        legal_balls: 0,
        maidens: 0,
        runs_conceded: 0,
        wickets: 0,
      });
    }
    return bowlMap.get(pid)!;
  };

  ensureBatter(striker);
  ensureBatter(nonStriker);
  ensureBowler(currentBowler);

  for (const ev of activeEvents) {
    const activeStrikerId = ev.striker_id ?? striker;
    const activeBowlerId = ev.bowler_id ?? currentBowler;
    if (activeBowlerId) currentBowler = activeBowlerId;

    const batStat = ensureBatter(activeStrikerId);
    const bowlStat = ensureBowler(activeBowlerId);

    const isWide = ev.extra_type === 'wide';
    const isNoBall = ev.extra_type === 'noball';
    const isBye = ev.extra_type === 'bye';
    const isLegBye = ev.extra_type === 'legbye';
    const isPenalty = ev.extra_type === 'penalty';

    const autoExtra = isWide || isNoBall ? 1 + ev.extra_runs : ev.extra_runs;
    const deliveryTotal = ev.runs_off_bat + autoExtra;
    totalRuns += deliveryTotal;

    if (isWide) wides += autoExtra;
    if (isNoBall) noBalls += autoExtra;
    if (isBye) byes += autoExtra;
    if (isLegBye) legByes += autoExtra;
    if (isPenalty) penalty += autoExtra;

    const isLegal = !isWide && !isNoBall && !isPenalty;
    const overIdx = Math.floor(legalBalls / 6);
    if (isLegal) {
      legalBalls += 1;
      if (bowlStat) bowlStat.legal_balls += 1;
    }

    // Batter stats: wides do not count as balls faced; byes/leg-byes do not add to batter runs
    if (batStat) {
      if (!isWide && !isPenalty) {
        batStat.balls_faced += 1;
      }
      if (!isBye && !isLegBye && !isPenalty) {
        batStat.runs += ev.runs_off_bat;
        if (ev.runs_off_bat === 4) batStat.fours += 1;
        if (ev.runs_off_bat === 6) batStat.sixes += 1;
      }
    }

    // Bowler runs conceded (excludes byes, leg-byes, penalty)
    const bowlerRuns = isBye || isLegBye || isPenalty ? 0 : deliveryTotal;
    if (bowlStat) {
      bowlStat.runs_conceded += bowlerRuns;
    }

    if (activeBowlerId && !isPenalty) {
      const prevOver = overRunsByBowler.get(overIdx) ?? {
        bowlerId: activeBowlerId,
        runs: 0,
        legalBalls: 0,
      };
      prevOver.runs += bowlerRuns;
      if (isLegal) prevOver.legalBalls += 1;
      overRunsByBowler.set(overIdx, prevOver);
    }

    // Wicket handling
    if (ev.is_wicket) {
      totalWickets += 1;
      const outId = ev.outgoing_player_id ?? activeStrikerId;
      const outStat = ensureBatter(outId);
      if (outStat) {
        outStat.is_out = true;
        outStat.dismissal_type = ev.wicket_type ?? 'Out';
        outStat.dismissed_by_bowler_id =
          ev.wicket_type === 'Run Out' ? null : activeBowlerId ?? null;
      }
      if (bowlStat && ev.wicket_type && ev.wicket_type !== 'Run Out') {
        bowlStat.wickets += 1;
      }
      if (ev.incoming_player_id) {
        ensureBatter(ev.incoming_player_id);
        if (outId === nonStriker) {
          nonStriker = ev.incoming_player_id;
        } else {
          striker = ev.incoming_player_id;
        }
      }
    }

    // Strike rotation on odd runs (runs_off_bat + bye/legbye/wide extra runs excluding the 1 wide/nb penalty)
    const physicalRuns =
      isWide || isNoBall ? ev.runs_off_bat + ev.extra_runs : isPenalty ? 0 : ev.runs_off_bat + ev.extra_runs;
    if (physicalRuns % 2 === 1) {
      [striker, nonStriker] = [nonStriker, striker];
    }

    // End of over: rotate strike and require next bowler if over just finished
    if (isLegal && legalBalls % 6 === 0) {
      [striker, nonStriker] = [nonStriker, striker];
      needsNextBowler = true;
    } else {
      needsNextBowler = false;
    }
  }

  // Compute maidens
  for (const ov of overRunsByBowler.values()) {
    if (ov.legalBalls === 6 && ov.runs === 0) {
      const b = bowlMap.get(ov.bowlerId);
      if (b) b.maidens += 1;
    }
  }

  const maxWickets = Math.max(1, playersPerTeam - 1);
  const oversDone = legalBalls >= oversPerInnings * 6;
  const allOut = totalWickets >= maxWickets;
  const targetChased =
    baseInnings.target_runs != null && totalRuns >= baseInnings.target_runs;

  const isCompleted = baseInnings.is_completed || oversDone || allOut || targetChased;
  if (isCompleted) {
    needsNextBowler = false;
  }

  // Respect manual bowler selection if current_bowler_player_id was updated after last event
  const finalBowler =
    !needsNextBowler && baseInnings.current_bowler_player_id
      ? baseInnings.current_bowler_player_id
      : currentBowler;

  return {
    innings: {
      ...baseInnings,
      total_runs: totalRuns,
      total_wickets: totalWickets,
      legal_balls: legalBalls,
      extras_wides: wides,
      extras_no_balls: noBalls,
      extras_byes: byes,
      extras_leg_byes: legByes,
      extras_penalty: penalty,
      striker_player_id: striker,
      non_striker_player_id: nonStriker,
      current_bowler_player_id: finalBowler,
      needs_next_bowler: needsNextBowler,
      is_completed: isCompleted,
    },
    battingStats: Array.from(batMap.values()),
    bowlingStats: Array.from(bowlMap.values()),
  };
}

export function computeMatchResult(
  match: MatchRecord,
  innings1: MatchInnings,
  innings2: MatchInnings,
  allBatStats: MatchBattingStat[],
  allBowlStats: MatchBowlingStat[],
  teams: Team[],
  players: Player[]
): MatchResult {
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const playerMap = new Map(players.map((p) => [p.id, p]));

  const t1 = teamMap.get(innings1.batting_team_id);
  const t2 = teamMap.get(innings2.batting_team_id);

  let winnerId: string | null = null;
  let margin = 'Match Tied';

  if (innings1.total_runs > innings2.total_runs) {
    winnerId = innings1.batting_team_id;
    const diff = innings1.total_runs - innings2.total_runs;
    margin = `${t1?.name ?? 'Team 1'} won by ${diff} run${diff === 1 ? '' : 's'}`;
  } else if (innings2.total_runs > innings1.total_runs) {
    winnerId = innings2.batting_team_id;
    const wktsLeft = Math.max(1, match.players_per_team - 1 - innings2.total_wickets);
    margin = `${t2?.name ?? 'Team 2'} won by ${wktsLeft} wicket${wktsLeft === 1 ? '' : 's'}`;
  }

  const topBat = [...allBatStats].sort((a, b) => b.runs - a.runs || a.balls_faced - b.balls_faced)[0] ?? null;
  const topBowl = [...allBowlStats].sort((a, b) => b.wickets - a.wickets || a.runs_conceded - b.runs_conceded)[0] ?? null;

  // Best individual impact score (runs + wickets * 25)
  const impactMap = new Map<string, number>();
  for (const b of allBatStats) {
    impactMap.set(b.player_id, (impactMap.get(b.player_id) ?? 0) + b.runs);
  }
  for (const bw of allBowlStats) {
    impactMap.set(bw.player_id, (impactMap.get(bw.player_id) ?? 0) + bw.wickets * 25);
  }
  let momId: string | null = topBat?.player_id ?? null;
  let bestImpact = -1;
  for (const [pid, pts] of impactMap.entries()) {
    if (pts > bestImpact) {
      bestImpact = pts;
      momId = pid;
    }
  }

  const totalFours = allBatStats.reduce((s, b) => s + b.fours, 0);
  const totalSixes = allBatStats.reduce((s, b) => s + b.sixes, 0);

  const topScorerName = topBat ? playerMap.get(topBat.player_id)?.name ?? 'Player' : '—';
  const topBowlerName = topBowl ? playerMap.get(topBowl.player_id)?.name ?? 'Player' : '—';

  return {
    match_id: match.id,
    winner_team_id: winnerId,
    winning_margin: margin,
    top_scorer_player_id: topBat?.player_id ?? null,
    top_bowler_player_id: topBowl?.player_id ?? null,
    mom_player_id: momId,
    total_fours: totalFours,
    total_sixes: totalSixes,
    summary_text: `${margin}. Top Scorer: ${topScorerName} (${topBat?.runs ?? 0}). Best Bowler: ${topBowlerName} (${topBowl?.wickets ?? 0} wkts).`,
    confirmed_by: null,
    confirmed_at: null,
  };
}

