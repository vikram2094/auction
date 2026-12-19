'use client';

import React from 'react';
import { Shield, Sparkles } from 'lucide-react';
import type { PlayerWithDetails } from '@/types/auction';

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function PlayerProfile({
  player,
  compact = false,
}: {
  player: PlayerWithDetails;
  compact?: boolean;
}) {
  const r = player.rating;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/25 to-amber-500/20 font-display text-lg font-extrabold text-white ring-1 ring-white/15">
          {player.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={player.avatar_url} alt={player.name} className="h-full w-full rounded-xl object-cover" />
          ) : (
            getInitials(player.name)
          )}
          {player.is_wicketkeeper && (
            <span
              title="Wicketkeeper"
              className="absolute -bottom-1 -right-1 rounded bg-amber-500 px-1 text-[9px] font-black text-slate-950"
            >
              WK
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h4 className="truncate font-semibold text-white">{player.name}</h4>
            {r?.overall != null && (
              <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-300 ring-1 ring-amber-500/30">
                <Sparkles className="h-2.5 w-2.5" />
                {r.overall}
              </span>
            )}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Shield className="h-3 w-3 text-emerald-400" />
              {player.playing_style}
            </span>
            <span>•</span>
            <span className="font-mono text-slate-300">Base {player.base_price}</span>
          </div>
        </div>
      </div>

      {!compact && r && (
        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            { label: 'BAT', val: r.batting, color: 'text-emerald-400' },
            { label: 'BOWL', val: r.bowling, color: 'text-sky-400' },
            { label: 'FIELD', val: r.fielding, color: 'text-amber-400' },
            { label: 'WK', val: r.wicketkeeping, color: 'text-purple-400' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-lg bg-[#141922] px-2 py-1.5 ring-1 ring-white/5">
              <div className="text-[10px] font-bold tracking-wider text-slate-500">{stat.label}</div>
              <div className={`font-mono text-sm font-bold ${stat.color}`}>{stat.val ?? '—'}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

