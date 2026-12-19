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
    <div className="broadcast-card flex flex-col rounded-2xl p-5 shadow-lg">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="h-3.5 w-3.5 rounded-full ring-2 ring-white/20"
              style={{ backgroundColor: team.color_hex }}
            />
            <h3 className="font-display text-2xl font-bold tracking-wide">{team.name}</h3>
          </div>
          {team.captain && (
            <p className="mt-1 flex items-center gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              <Crown className="h-3.5 w-3.5" style={{ color: 'var(--color-accent)' }} />
              Captain: <span className="font-semibold">{team.captain.display_name}</span>
            </p>
          )}
        </div>

        <div className="text-right">
          <div className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
            Avg OVR
          </div>
          <div className="inline-flex items-center gap-1 font-mono text-lg font-black" style={{ color: 'var(--color-primary)' }}>
            <Star className="h-4 w-4" />
            {team.avg_rating || '—'}
          </div>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-3 gap-2 rounded-xl p-3 text-center" style={{ backgroundColor: 'var(--bg-elevated)' }}>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Spent</div>
          <div className="font-mono text-sm font-bold">{team.total_spent} Cr</div>
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Remaining</div>
          <div className="font-mono text-sm font-bold" style={{ color: 'var(--color-primary)' }}>{team.remaining_budget} Cr</div>
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Squad</div>
          <div className="font-mono text-sm font-bold" style={{ color: 'var(--color-accent)' }}>
            {team.players.length}/{maxSquadSize}
          </div>
        </div>
      </div>

      {isIncomplete && (
        <div
          className="mb-3 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'rgba(38, 117, 245, 0.10)',
            color: 'var(--color-primary)',
          }}
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>Below minimum squad size ({minSquadSize})</span>
        </div>
      )}

      <SquadList players={team.players} />
    </div>
  );
}
