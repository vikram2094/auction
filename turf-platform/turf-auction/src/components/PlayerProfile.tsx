'use client';

import React from 'react';
import { Shield, Sparkles } from 'lucide-react';
import type { PlayerWithDetails } from '@/types/auction';

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function PlayerProfile({
  player,
  playerCode,
  compact = false,
}: {
  player: PlayerWithDetails;
  playerCode?: string | null;
  compact?: boolean;
}) {
  const r = player.rating;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <div
          className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl font-display text-lg font-extrabold text-white"
          style={{ background: 'linear-gradient(135deg, #2675F5 0%, #101C35 100%)' }}
        >
          {player.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={player.avatar_url} alt={player.name} className="h-full w-full object-cover" />
          ) : (
            getInitials(player.name)
          )}
          {player.is_wicketkeeper && (
            <span
              title="Wicketkeeper"
              className="absolute -bottom-1 -right-1 rounded px-1 text-[9px] font-black text-white"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              WK
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {playerCode && (
              <span
                className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-white"
                style={{ backgroundColor: 'var(--color-primary)' }}
              >
                {playerCode}
              </span>
            )}
            <h4 className="truncate font-semibold">{player.name}</h4>
            {r?.overall != null && (
              <span
                className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-mono text-[11px] font-bold"
                style={{ backgroundColor: 'rgba(38, 117, 245, 0.14)', color: 'var(--color-primary)' }}
              >
                <Sparkles className="h-2.5 w-2.5" />
                {r.overall}
              </span>
            )}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
            <span className="inline-flex items-center gap-1">
              <Shield className="h-3 w-3" style={{ color: 'var(--color-accent)' }} />
              {player.playing_style}
            </span>
            <span>•</span>
            <span className="font-mono">Base {player.base_price} Cr</span>
          </div>
        </div>
      </div>

      {!compact && r && (
        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            { label: 'BAT', val: r.batting },
            { label: 'BOWL', val: r.bowling },
            { label: 'FIELD', val: r.fielding },
            { label: 'WK', val: r.wicketkeeping },
          ].map((stat) => (
            <div key={stat.label} className="rounded-lg p-1.5" style={{ backgroundColor: 'var(--bg-elevated)' }}>
              <div className="text-[10px] font-bold tracking-wider" style={{ color: 'var(--text-muted)' }}>
                {stat.label}
              </div>
              <div className="font-mono text-sm font-bold" style={{ color: 'var(--color-primary)' }}>
                {stat.val ?? '—'}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
