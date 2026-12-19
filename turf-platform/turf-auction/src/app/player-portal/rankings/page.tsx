'use client';

import React from 'react';
import { Award, Medal } from 'lucide-react';
import { PortalNavbar } from '@/components/PortalNavbar';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { usePortalStore } from '@/lib/portal-store';

export default function PortalRankingsPage() {
  const { rankings, profiles, getPerformanceFor, hydrated } = usePortalStore();
  const profileMap = new Map(profiles.map((p) => [p.id, p]));

  return (
    <div className="min-h-screen flex flex-col">
      <PortalNavbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl" style={{ backgroundColor: 'rgba(38, 117, 245, 0.16)', color: 'var(--color-primary)' }}>
            <Medal className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-4xl font-extrabold uppercase">
              PLAYER RANKINGS &amp; LEADERBOARD
            </h1>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Ranked by career runs, wickets, catches, run-outs, and Man of the Match awards.
            </p>
          </div>
        </div>

        {!hydrated ? (
          <div className="h-48 animate-pulse rounded-2xl bg-white/10" />
        ) : (
          <div className="tech-card overflow-x-auto rounded-2xl">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-[11px] font-bold uppercase tracking-wider" style={{ borderColor: 'var(--border-card)', color: 'var(--text-muted)' }}>
                <tr>
                  <th className="px-4 py-3.5">Rank</th>
                  <th className="px-4 py-3.5">Player</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Matches</th>
                  <th className="px-4 py-3.5">Runs (SR)</th>
                  <th className="px-4 py-3.5">Wkts (Econ)</th>
                  <th className="px-4 py-3.5">MoM</th>
                  <th className="px-4 py-3.5">Points / Tier</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-card)' }}>
                {rankings.map((r) => {
                  const prof = profileMap.get(r.player_profile_id);
                  if (!prof) return null;
                  const perf = getPerformanceFor(prof.id);
                  return (
                    <tr key={r.player_profile_id} className="transition hover:bg-[#2675F5]/[0.04]">
                      <td className="px-4 py-3.5 font-mono text-base font-black" style={{ color: 'var(--color-primary)' }}>
                        #{r.rank_position}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold">{prof.full_name}</div>
                        <div className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {prof.player_id} • {prof.city || 'Turf'}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold" style={{ color: 'var(--color-accent)' }}>
                        {prof.playing_role}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs">{perf.matches_played}</td>
                      <td className="px-4 py-3.5 font-mono text-xs">
                        {perf.total_runs} <span style={{ color: 'var(--text-muted)' }}>({perf.strike_rate})</span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs" style={{ color: 'var(--color-primary)' }}>
                        {perf.total_wickets} <span style={{ color: 'var(--text-muted)' }}>({perf.economy_rate})</span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs" style={{ color: 'var(--color-accent)' }}>
                        <span className="inline-flex items-center gap-1">
                          <Award className="h-3.5 w-3.5" /> {perf.mom_awards}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-mono text-sm font-black">{r.ranking_points}</span>
                        <span
                          className="ml-2 rounded px-2 py-0.5 text-[10px] font-bold uppercase"
                          style={{ backgroundColor: 'rgba(38, 117, 245, 0.15)', color: 'var(--color-primary)' }}
                        >
                          {r.tier}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
      <MobileBottomNav />
    </div>
  );
}
