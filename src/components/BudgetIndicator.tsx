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
    <div className="rounded-2xl border border-white/10 bg-[#0d1117] p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wallet className="h-4 w-4 text-emerald-400" />
          <h3 className="font-display text-lg font-bold tracking-wide text-white">TEAM PURSES</h3>
        </div>
        <span className="text-[11px] text-slate-400">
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
              className={`rounded-xl p-3 transition ${
                isLeading
                  ? 'border border-amber-400/50 bg-amber-500/10'
                  : 'bg-[#141922] ring-1 ring-white/5'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: team.color_hex }}
                  />
                  <span className="truncate text-sm font-bold text-white">{team.name}</span>
                  {isLeading && (
                    <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[9px] font-black uppercase text-slate-950">
                      LEADING
                    </span>
                  )}
                </div>
                <div className="text-right font-mono text-sm font-extrabold text-emerald-400">
                  {team.remaining_budget} <span className="text-[10px] text-slate-400">Cr</span>
                </div>
              </div>

              <div className="mt-2 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pct}%`, backgroundColor: team.color_hex }}
                  />
                </div>
                <span className="font-mono text-[11px] text-slate-400">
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

