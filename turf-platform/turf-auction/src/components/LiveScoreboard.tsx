'use client';

import React from 'react';
import { Radio, Shield, Trophy } from 'lucide-react';
import type { AuctionBundle } from '@/types/auction';
import type { MatchBundle } from '@/types/match';
import { computeRequiredRunRate, computeRunRate, formatOvers } from '@/lib/cricket-scoring';

export function LiveScoreboard({
  auction,
  matchBundle,
  tvMode = false,
}: {
  auction: AuctionBundle;
  matchBundle: MatchBundle;
  tvMode?: boolean;
}) {
  const { match, innings, batting_stats, bowling_stats, events, commentary, result } = matchBundle;
  const curInn = innings.find((i) => i.innings_number === match.current_innings_number) ?? innings[0];
  const batTeam = auction.teams.find((t) => t.id === curInn?.batting_team_id);
  const bowlTeam = auction.teams.find((t) => t.id === curInn?.bowling_team_id);

  const playerMap = new Map(auction.players.map((p) => [p.id, p]));
  const striker = curInn?.striker_player_id ? playerMap.get(curInn.striker_player_id) : null;
  const nonStriker = curInn?.non_striker_player_id ? playerMap.get(curInn.non_striker_player_id) : null;
  const bowler = curInn?.current_bowler_player_id ? playerMap.get(curInn.current_bowler_player_id) : null;

  const strikerStat = curInn
    ? batting_stats.find((b) => b.innings_id === curInn.id && b.player_id === curInn.striker_player_id)
    : null;
  const nonStrikerStat = curInn
    ? batting_stats.find((b) => b.innings_id === curInn.id && b.player_id === curInn.non_striker_player_id)
    : null;
  const bowlerStat = curInn
    ? bowling_stats.find((bw) => bw.innings_id === curInn.id && bw.player_id === curInn.current_bowler_player_id)
    : null;

  const recentEvents = events
    .filter((e) => curInn && e.innings_id === curInn.id && !e.is_deleted)
    .slice(-10);

  const lastEvent = recentEvents[recentEvents.length - 1];
  const bannerText = lastEvent?.is_wicket
    ? 'WICKET!'
    : lastEvent?.runs_off_bat === 6
      ? 'MAXIMUM SIX!'
      : lastEvent?.runs_off_bat === 4
        ? 'FOUR!'
        : null;

  const oversStr = curInn ? formatOvers(curInn.legal_balls) : '0.0';
  const crr = curInn ? computeRunRate(curInn.total_runs, curInn.legal_balls) : '0.00';
  const rrr = curInn
    ? computeRequiredRunRate(curInn.target_runs, curInn.total_runs, match.overs_per_innings, curInn.legal_balls)
    : null;

  const remainingRuns =
    curInn?.target_runs != null ? Math.max(0, curInn.target_runs - curInn.total_runs) : null;
  const remainingBalls = curInn ? Math.max(0, match.overs_per_innings * 6 - curInn.legal_balls) : 0;

  const totalExtras = curInn
    ? curInn.extras_wides +
      curInn.extras_no_balls +
      curInn.extras_byes +
      curInn.extras_leg_byes +
      curInn.extras_penalty
    : 0;

  return (
    <div className="space-y-5">
      {/* Top Broadcast Status Bar */}
      <div className="broadcast-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="flex items-center gap-3">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider"
            style={{ backgroundColor: 'rgba(53, 211, 242, 0.16)', color: 'var(--color-accent)' }}
          >
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            {match.status === 'live' ? 'LIVE MATCH' : match.status.replace('_', ' ').toUpperCase()}
          </span>
          <div>
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide">
              {match.match_name}
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Innings {match.current_innings_number} • {batTeam?.name ?? 'Batting'} vs{' '}
              {bowlTeam?.name ?? 'Bowling'} ({match.format})
            </p>
          </div>
        </div>

        {bannerText && match.status === 'live' && (
          <div
            className={`animate-pulse rounded-xl px-4 py-1.5 font-display text-xl font-black tracking-widest ${
              lastEvent?.is_wicket ? 'bg-red-500 text-white' : 'bg-[#2675F5] text-white'
            }`}
          >
            {bannerText}
          </div>
        )}
      </div>

      {/* Main Scoreboard Stage */}
      {curInn && (
        <div className="broadcast-stage relative overflow-hidden rounded-3xl p-6 text-[#F4F7FC] shadow-2xl">
          <div
            className="absolute inset-x-0 top-0 h-1.5"
            style={{ background: 'linear-gradient(90deg, #2675F5 0%, #51C8F5 50%, #2675F5 100%)' }}
          />

          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#51C8F5]">
                <Shield className="h-4 w-4" style={{ color: batTeam?.color_hex }} />
                {batTeam?.name} Batting
              </div>
              <div className="mt-1 flex items-baseline gap-4">
                <span className={`font-mono font-black tracking-tight text-white ${tvMode ? 'text-7xl' : 'text-5xl sm:text-6xl'}`}>
                  {curInn.total_runs}/{curInn.total_wickets}
                </span>
                <span className="font-mono text-2xl font-bold text-[#9DB0CE]">
                  ({oversStr} / {match.overs_per_innings} ov)
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-4 font-mono text-xs text-[#9DB0CE]">
                <span>CRR: <strong className="text-white">{crr}</strong></span>
                {curInn.target_runs != null && (
                  <>
                    <span>Target: <strong className="text-[#51C8F5]">{curInn.target_runs}</strong></span>
                    <span>RRR: <strong className="text-[#3985FF]">{rrr}</strong></span>
                    <span>Need <strong className="text-white">{remainingRuns}</strong> off <strong className="text-white">{remainingBalls}</strong> balls</span>
                  </>
                )}
                <span>Extras: <strong className="text-white">{totalExtras}</strong></span>
              </div>
            </div>

            {/* Recent Balls Strip */}
            <div className="flex flex-col items-start gap-2 md:items-end">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#9DB0CE]">
                Recent Deliveries
              </span>
              <div className="flex flex-wrap gap-1.5">
                {recentEvents.length === 0 ? (
                  <span className="text-xs text-[#9DB0CE]">Waiting for first ball...</span>
                ) : (
                  recentEvents.map((ev) => {
                    const label = ev.is_wicket
                      ? 'W'
                      : ev.extra_type === 'wide'
                        ? `${1 + ev.extra_runs}wd`
                        : ev.extra_type === 'noball'
                          ? `${1 + ev.runs_off_bat}nb`
                          : ev.extra_type === 'bye'
                            ? `${ev.extra_runs}b`
                            : ev.extra_type === 'legbye'
                              ? `${ev.extra_runs}lb`
                              : `${ev.runs_off_bat}`;
                    const bg = ev.is_wicket
                      ? 'bg-red-500 text-white'
                      : ev.runs_off_bat === 6
                        ? 'bg-[#35D3F2] text-[#080F20]'
                        : ev.runs_off_bat === 4
                          ? 'bg-[#2675F5] text-white'
                          : 'bg-white/10 text-white';
                    return (
                      <span
                        key={ev.id}
                        className={`flex h-8 min-w-8 items-center justify-center rounded-lg px-2 font-mono text-xs font-black ${bg}`}
                      >
                        {label}
                      </span>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Batsmen & Bowler Row */}
          <div className="mt-6 grid gap-4 border-t border-white/10 pt-5 md:grid-cols-2">
            {/* Batsmen */}
            <div className="space-y-2 rounded-2xl bg-[#080F20]/70 p-4">
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#9DB0CE]">
                At The Crease
              </div>
              {[
                { p: striker, st: strikerStat, onStrike: true },
                { p: nonStriker, st: nonStrikerStat, onStrike: false },
              ].map((row, i) => {
                const sr =
                  row.st && row.st.balls_faced > 0
                    ? ((row.st.runs / row.st.balls_faced) * 100).toFixed(1)
                    : '0.0';
                return (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className={row.onStrike ? 'font-bold text-[#51C8F5]' : 'font-semibold text-white'}>
                        {row.p?.name ?? '—'} {row.onStrike ? '*' : ''}
                      </span>
                    </div>
                    <div className="font-mono text-xs text-[#9DB0CE]">
                      <strong className="text-sm text-white">{row.st?.runs ?? 0}</strong> ({row.st?.balls_faced ?? 0}) • 4s:{row.st?.fours ?? 0} 6s:{row.st?.sixes ?? 0} • SR:{sr}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Current Bowler */}
            <div className="flex flex-col justify-between rounded-2xl bg-[#080F20]/70 p-4">
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#9DB0CE]">
                Current Bowler
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="font-display text-2xl font-bold text-white">
                  {bowler?.name ?? 'Select Bowler'}
                </span>
                <div className="font-mono text-xs text-[#9DB0CE]">
                  O:<strong className="text-white">{bowlerStat ? formatOvers(bowlerStat.legal_balls) : '0.0'}</strong> • M:<strong className="text-white">{bowlerStat?.maidens ?? 0}</strong> • R:<strong className="text-white">{bowlerStat?.runs_conceded ?? 0}</strong> • W:<strong className="text-[#51C8F5]">{bowlerStat?.wickets ?? 0}</strong> • Econ:<strong className="text-white">{bowlerStat ? computeRunRate(bowlerStat.runs_conceded, bowlerStat.legal_balls) : '0.00'}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Match Result Summary Banner */}
      {result && (
        <div className="broadcast-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--color-accent)' }}>
            <Trophy className="h-4 w-4" /> Match Result
          </div>
          <h3 className="mt-1 font-display text-3xl font-extrabold uppercase">{result.winning_margin}</h3>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            {result.summary_text} • Total Boundaries: {result.total_fours} Fours, {result.total_sixes} Sixes
          </p>
        </div>
      )}

      {/* Ball-by-Ball Commentary */}
      <div className="broadcast-card rounded-2xl p-5">
        <h3 className="mb-3 font-display text-xl font-bold uppercase tracking-wide">
          LIVE COMMENTARY
        </h3>
        <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
          {commentary.map((c) => (
            <div
              key={c.id}
              className="rounded-xl px-3.5 py-2 text-xs"
              style={{ backgroundColor: 'var(--bg-elevated)' }}
            >
              <span className="font-semibold">{c.text}</span>
              {c.is_manual && (
                <span className="ml-2 text-[10px] uppercase" style={{ color: 'var(--color-accent)' }}>
                  ({c.created_by})
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

