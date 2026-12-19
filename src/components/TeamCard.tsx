'use client';

import React from 'react';
import { AlertTriangle, Crown, Star } from 'lucide-react';
import type { TeamWithSquad } from '@/types/auction';
import { SquadList } from '@/components/SquadList';

export function TeamCard({
  team,
  minSquadSize,
  maxSquadSize,
}: {
  team: TeamWithSquad;
  minSquadSize: number;
  maxSquadSize: number;
}) {
  const isIncomplete = team.players.length < minSquadSize;

  return (
    <div className="flex flex-col rounded-2xl border border-white/10 bg-[#0d1117] p-5 shadow-lg">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="h-3.5 w-3.5 rounded-full ring-2 ring-white/20"
              style={{ backgroundColor: team.color_hex }}
            />
            <h3 className="font-display text-2xl font-bold tracking-wide text-white">{team.name}</h3>
          </div>
          {team.captain && (
            <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
              <Crown className="h-3.5 w-3.5 text-amber-400" />
              Captain: <span className="font-semibold text-slate-200">{team.captain.display_name}</span>
            </p>
          )}
        </div>

        <div className="text-right">
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Avg OVR</div>
          <div className="inline-flex items-center gap-1 font-mono text-lg font-black text-amber-400">
            <Star className="h-4 w-4 fill-amber-400/30" />
            {team.avg_rating || '—'}
          </div>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-3 gap-2 rounded-xl bg-[#141922] p-3 text-center ring-1 ring-white/5">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Spent</div>
          <div className="font-mono text-sm font-bold text-white">{team.total_spent} Cr</div>
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Remaining</div>
          <div className="font-mono text-sm font-bold text-emerald-400">{team.remaining_budget} Cr</div>
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Squad</div>
          <div className="font-mono text-sm font-bold text-amber-300">
            {team.players.length}/{maxSquadSize}
          </div>
        </div>
      </div>

      {isIncomplete && (
        <div className="mb-3 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>Below minimum squad size ({minSquadSize})</span>
        </div>
      )}

      <SquadList players={team.players} />
    </div>
  );
}

