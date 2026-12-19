'use client';

import React from 'react';
import type { TeamWithSquad } from '@/types/auction';
import { getInitials } from '@/components/PlayerProfile';

export function SquadList({ players }: { players: TeamWithSquad['players'] }) {
  if (players.length === 0) {
    return (
      <div
        className="rounded-xl border border-dashed p-4 text-center text-xs"
        style={{ borderColor: 'var(--border-card)', color: 'var(--text-muted)' }}
      >
        No players drafted yet.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {players.map(({ team_player, player }) => (
        <div
          key={team_player.id}
          className="flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-xs"
          style={{ backgroundColor: 'var(--bg-elevated)' }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg font-display text-xs font-extrabold text-white"
              style={{ background: 'linear-gradient(135deg, #2675F5 0%, #101C35 100%)' }}
            >
              {player.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={player.avatar_url}
                  alt={player.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                getInitials(player.name)
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate font-semibold">{player.name}</span>
                {player.rating?.overall != null && (
                  <span
                    className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold"
                    style={{ backgroundColor: 'rgba(38, 117, 245, 0.15)', color: 'var(--color-primary)' }}
                  >
                    {player.rating.overall}
                  </span>
                )}
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {player.playing_style}
                {player.is_wicketkeeper ? ' • WK' : ''}
              </div>
            </div>
          </div>
          <span className="shrink-0 font-mono text-xs font-extrabold" style={{ color: 'var(--color-accent)' }}>
            {team_player.purchase_price} Cr
          </span>
        </div>
      ))}
    </div>
  );
}
