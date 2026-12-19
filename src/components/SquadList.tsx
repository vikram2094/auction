'use client';

import React from 'react';
import type { TeamWithSquad } from '@/types/auction';

export function SquadList({ players }: { players: TeamWithSquad['players'] }) {
  if (players.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-slate-500">
        No players drafted yet.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {players.map(({ team_player, player }) => (
        <div
          key={team_player.id}
          className="flex items-center justify-between rounded-xl bg-[#141922] px-3 py-2 text-xs ring-1 ring-white/5"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate font-semibold text-white">{player.name}</span>
              {player.rating?.overall != null && (
                <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                  {player.rating.overall}
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-400">
              {player.playing_style}
              {player.is_wicketkeeper ? ' • WK' : ''}
            </div>
          </div>
          <span className="font-mono text-xs font-extrabold text-emerald-400">
            {team_player.purchase_price} Cr
          </span>
        </div>
      ))}
    </div>
  );
}

