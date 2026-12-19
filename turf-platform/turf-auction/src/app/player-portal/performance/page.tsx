'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Award, BarChart3, CheckCircle2, Clock, Plus } from 'lucide-react';
import { PortalNavbar } from '@/components/PortalNavbar';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { PerformanceChart } from '@/components/PerformanceChart';
import { AnimatedCounter } from '@/components/AnimatedCounter';
import { usePortalStore } from '@/lib/portal-store';
import { computeExtendedStats } from '@/lib/stats-helpers';

export default function PortalPerformancePage() {
  const { myProfile, matchStats, logMatchPerformance, hydrated } = usePortalStore();

  const [matchName, setMatchName] = useState('');
  const [matchDate, setMatchDate] = useState('2026-12-19');
  const [runs, setRuns] = useState(0);
  const [balls, setBalls] = useState(0);
  const [wickets, setWickets] = useState(0);
  const [overs, setOvers] = useState(0);
  const [conceded, setConceded] = useState(0);
  const [catches, setCatches] = useState(0);
  const [runOuts, setRunOuts] = useState(0);
  const [isMom, setIsMom] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  const stats = myProfile ? computeExtendedStats(myProfile.id, matchStats) : null;
  const myMatches = myProfile
    ? matchStats.filter((m) => m.player_profile_id === myProfile.id)
    : [];

  const handleLog = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setAdded(false);
    const res = await logMatchPerformance({
      match_name: matchName,
      match_date: matchDate,
      runs_scored: runs,
      balls_faced: balls,
      wickets_taken: wickets,
      overs_bowled: overs,
      runs_conceded: conceded,
      catches,
      run_outs: runOuts,
      is_mom: isMom,
    });
    if (!res.ok) {
      setError(res.error || 'Could not log match.');
      return;
    }
    setMatchName('');
    setRuns(0);
    setBalls(0);
    setWickets(0);
    setOvers(0);
    setConceded(0);
    setCatches(0);
    setRunOuts(0);
    setIsMom(false);
    setAdded(true);
  };

  const inputStyle = {
    backgroundColor: 'var(--bg-elevated)',
    borderColor: 'var(--border-card)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="min-h-screen flex flex-col">
      <PortalNavbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 space-y-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--color-accent)' }}>
            Analytics &amp; Match Logs
          </span>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase">
            PERFORMANCE &amp; STATISTICS
          </h1>
        </div>

        {!hydrated ? (
          <div className="h-48 animate-pulse rounded-2xl bg-white/10" />
        ) : !myProfile || !stats ? (
          <div className="tech-card rounded-2xl p-8 text-center">
            <Link
              href="/player-portal/register"
              className="rounded-xl px-5 py-2.5 text-xs font-black uppercase text-white"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              Register Profile First
            </Link>
          </div>
        ) : (
          <>
            <div className="grid gap-5 md:grid-cols-3">
              <div className="tech-card rounded-2xl p-5">
                <h2 className="mb-3 font-display text-xl font-bold uppercase" style={{ color: 'var(--color-primary)' }}>
                  BATTING
                </h2>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div><span style={{ color: 'var(--text-muted)' }}>Matches:</span> <strong className="font-mono text-base"><AnimatedCounter value={stats.matches} /></strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Runs:</span> <strong className="font-mono text-base"><AnimatedCounter value={stats.runs} /></strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Balls Faced:</span> <strong className="font-mono text-base">{stats.ballsFaced}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Strike Rate:</span> <strong className="font-mono text-base">{stats.strikeRate}</strong></div>
                  <div className="col-span-2"><span style={{ color: 'var(--text-muted)' }}>Highest Score:</span> <strong className="font-mono text-base" style={{ color: 'var(--color-accent)' }}>{stats.highestScore}</strong></div>
                </div>
              </div>

              <div className="tech-card rounded-2xl p-5">
                <h2 className="mb-3 font-display text-xl font-bold uppercase" style={{ color: 'var(--color-accent)' }}>
                  BOWLING
                </h2>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div><span style={{ color: 'var(--text-muted)' }}>Overs:</span> <strong className="font-mono text-base">{stats.overs}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Wickets:</span> <strong className="font-mono text-base"><AnimatedCounter value={stats.wickets} /></strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Runs Conceded:</span> <strong className="font-mono text-base">{stats.runsConceded}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Economy Rate:</span> <strong className="font-mono text-base">{stats.economyRate}</strong></div>
                  <div className="col-span-2"><span style={{ color: 'var(--text-muted)' }}>Best Bowling:</span> <strong className="font-mono text-base" style={{ color: 'var(--color-primary)' }}>{stats.bestBowling}</strong></div>
                </div>
              </div>

              <div className="tech-card rounded-2xl p-5">
                <h2 className="mb-3 font-display text-xl font-bold uppercase" style={{ color: 'var(--color-primary)' }}>
                  FIELDING
                </h2>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div><span style={{ color: 'var(--text-muted)' }}>Catches:</span> <strong className="font-mono text-base"><AnimatedCounter value={stats.catches} /></strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Run-outs:</span> <strong className="font-mono text-base"><AnimatedCounter value={stats.runOuts} /></strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Stumpings:</span> <strong className="font-mono text-base">{stats.stumpings}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>MoM Awards:</span> <strong className="font-mono text-base" style={{ color: 'var(--color-accent)' }}>{stats.momAwards}</strong></div>
                </div>
              </div>
            </div>

            <PerformanceChart matches={myMatches} />

            <div className="grid gap-6 lg:grid-cols-12">
              <form onSubmit={handleLog} className="tech-card rounded-2xl p-6 space-y-4 lg:col-span-5">
                <div className="flex items-center gap-2 text-sm font-bold uppercase" style={{ color: 'var(--color-primary)' }}>
                  <BarChart3 className="h-4 w-4" /> Submit Match Performance
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Match Name</label>
                    <input type="text" required value={matchName} onChange={(e) => setMatchName(e.target.value)} placeholder="e.g. Saturday Turf Cup" style={inputStyle} className="w-full rounded-xl border px-3 py-2 text-sm" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Match Date</label>
                    <input type="date" value={matchDate} onChange={(e) => setMatchDate(e.target.value)} style={inputStyle} className="w-full rounded-xl border px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Runs Scored</label>
                    <input type="number" min={0} value={runs} onChange={(e) => setRuns(Number(e.target.value))} style={inputStyle} className="w-full rounded-xl border px-3 py-2 font-mono text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Balls Faced</label>
                    <input type="number" min={0} value={balls} onChange={(e) => setBalls(Number(e.target.value))} style={inputStyle} className="w-full rounded-xl border px-3 py-2 font-mono text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Wickets</label>
                    <input type="number" min={0} value={wickets} onChange={(e) => setWickets(Number(e.target.value))} style={inputStyle} className="w-full rounded-xl border px-3 py-2 font-mono text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Overs Bowled</label>
                    <input type="number" min={0} step={0.1} value={overs} onChange={(e) => setOvers(Number(e.target.value))} style={inputStyle} className="w-full rounded-xl border px-3 py-2 font-mono text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Runs Conceded</label>
                    <input type="number" min={0} value={conceded} onChange={(e) => setConceded(Number(e.target.value))} style={inputStyle} className="w-full rounded-xl border px-3 py-2 font-mono text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Catches</label>
                    <input type="number" min={0} value={catches} onChange={(e) => setCatches(Number(e.target.value))} style={inputStyle} className="w-full rounded-xl border px-3 py-2 font-mono text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Run-outs</label>
                    <input type="number" min={0} value={runOuts} onChange={(e) => setRunOuts(Number(e.target.value))} style={inputStyle} className="w-full rounded-xl border px-3 py-2 font-mono text-sm" />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer" style={{ color: 'var(--color-primary)' }}>
                      <input type="checkbox" checked={isMom} onChange={(e) => setIsMom(e.target.checked)} className="h-4 w-4 accent-[#2675F5]" />
                      Man of the Match
                    </label>
                  </div>
                </div>

                {error && <div className="rounded-lg bg-red-500/10 p-2 text-xs text-red-400">{error}</div>}
                {added && <div className="rounded-lg bg-[#2675F5]/15 p-2 text-xs" style={{ color: 'var(--color-primary)' }}>Match logged (pending admin verification)!</div>}

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-black uppercase text-white"
                  style={{ backgroundColor: 'var(--color-primary)' }}
                >
                  <Plus className="h-4 w-4" /> Submit Match Stats
                </button>
              </form>

              <div className="tech-card rounded-2xl p-6 lg:col-span-7">
                <h2 className="mb-4 font-display text-2xl font-bold uppercase">
                  MATCH HISTORY ({myMatches.length})
                </h2>

                {myMatches.length === 0 ? (
                  <div className="rounded-xl border border-dashed p-8 text-center text-xs" style={{ borderColor: 'var(--border-card)', color: 'var(--text-muted)' }}>
                    No matches logged yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {myMatches.map((m) => (
                      <div key={m.id} className="rounded-xl border p-4" style={{ borderColor: 'var(--border-card)' }}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold">{m.match_name}</span>
                              {m.is_mom && (
                                <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold" style={{ backgroundColor: 'rgba(81, 200, 245, 0.16)', color: 'var(--color-accent)' }}>
                                  <Award className="h-3 w-3" /> MoM
                                </span>
                              )}
                            </div>
                            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{m.match_date}</div>
                          </div>

                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
                            style={{
                              color: m.verification_status === 'verified' ? 'var(--color-primary)' : 'var(--color-accent)',
                              backgroundColor: m.verification_status === 'verified' ? 'rgba(38, 117, 245, 0.14)' : 'rgba(81, 200, 245, 0.14)',
                            }}
                          >
                            {m.verification_status === 'verified' ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                            {m.verification_status === 'verified' ? 'Verified' : 'Player Submitted'}
                          </span>
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-mono sm:grid-cols-4">
                          <div>Bat: <strong style={{ color: 'var(--color-primary)' }}>{m.runs_scored}({m.balls_faced})</strong></div>
                          <div>Bowl: <strong style={{ color: 'var(--color-accent)' }}>{m.wickets_taken}/{m.runs_conceded}</strong> ({m.overs_bowled}ov)</div>
                          <div>Catches: <strong>{m.catches}</strong></div>
                          <div>Run-outs: <strong>{m.run_outs}</strong></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>

      <MobileBottomNav />
    </div>
  );
}
