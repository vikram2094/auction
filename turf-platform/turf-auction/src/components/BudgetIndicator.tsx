'use client';

import React from 'react';
import { Wallet } from 'lucide-react';
import type { TeamWithSquad } from '@/types/auction';

export function BudgetIndicator({
  teams,
  minSquadSize,
  maxSquadSize,
  highestTeamId,
}: {
  teams: TeamWithSquad[];
  minSquadSize: number;
  maxSquadSize: number;
  highestTeamId?: string | null;
}) {
  return (
    <div className="broadcast-card rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wallet className="h-4 w-4" style={{ color: 'var(--color-primary)' }} />
          <h3 className="font-display text-lg font-bold tracking-wide">TEAM PURSES</h3>
        </div>
        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          Squad {minSquadSize}–{maxSquadSize}
        </span>
      </div>

      <div className="space-y-2.5">
        {teams.map((team) => {
          const pct = Math.max(0, Math.min(100, (team.remaining_budget / team.starting_budget) * 100));
          const isLeading = highestTeamId === team.id;
          return (
            <div
              key={team.id}
              className="rounded-xl border p-3 transition"
              style={{
                borderColor: isLeading ? 'var(--color-accent)' : 'var(--border-card)',
                backgroundColor: isLeading ? 'rgba(81, 200, 245, 0.10)' : 'var(--bg-elevated)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: team.color_hex }}
                  />
                  <span className="truncate text-sm font-bold">{team.name}</span>
                  {isLeading && (
                    <span
                      className="rounded px-1.5 py-0.5 text-[9px] font-black uppercase text-[#080F20]"
                      style={{ backgroundColor: 'var(--color-accent)' }}
                    >
                      LEADING
                    </span>
                  )}
                </div>
                <div className="text-right font-mono text-sm font-extrabold" style={{ color: 'var(--color-primary)' }}>
                  {team.remaining_budget} <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Cr</span>
                </div>
              </div>

              <div className="mt-2 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-500/20">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pct}%`, backgroundColor: team.color_hex }}
                  />
                </div>
                <span className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {team.players.length}/{maxSquadSize}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
