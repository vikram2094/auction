'use client';

import React from 'react';
import { Award, MapPin, Shield, X } from 'lucide-react';
import type { PlayerWithDetails, PublicPlayerProfile } from '@/types/auction';
import { getInitials } from '@/components/PlayerProfile';
import { computePlayerPerformance } from '../../../shared/shared-utilities';

export function ReadOnlyPlayerDetailsModal({
  player,
  portalProfile,
  onClose,
}: {
  player: PlayerWithDetails | null;
  portalProfile: PublicPlayerProfile | null;
  onClose: () => void;
}) {
  if (!player) return null;

  const matchStats = (() => {
    try {
      const raw = localStorage.getItem('turf_platform_match_stats_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  })();

  const perf = portalProfile ? computePlayerPerformance(portalProfile.id, matchStats) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="broadcast-card w-full max-w-xl rounded-3xl p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-card)' }}>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--color-accent)' }}>
              Read-Only Player Profile
            </span>
            {portalProfile && (
              <span
                className="rounded px-2 py-0.5 font-mono text-xs font-bold text-white"
                style={{ backgroundColor: 'var(--color-primary)' }}
              >
                {portalProfile.player_id}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 transition hover:opacity-75"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          <div
            className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#35D3F2]/50 font-display text-3xl font-extrabold text-white"
            style={{ background: 'linear-gradient(135deg, #2675F5 0%, #101C35 100%)' }}
          >
            {player.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={player.avatar_url} alt={player.name} className="h-full w-full object-cover" />
            ) : (
              getInitials(player.name)
            )}
          </div>

          <div className="flex-1 text-center sm:text-left">
            <h3 className="font-display text-3xl font-extrabold uppercase">{player.name}</h3>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2 text-xs sm:justify-start" style={{ color: 'var(--text-muted)' }}>
              <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--color-primary)' }}>
                <Shield className="h-3.5 w-3.5" />
                {portalProfile?.playing_role ?? player.playing_style}
              </span>
              {portalProfile?.city && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {portalProfile.city}
                </span>
              )}
              {portalProfile?.experience && <span>• {portalProfile.experience}</span>}
            </div>

            {portalProfile && (
              <p className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                {portalProfile.batting_style} Bat • {portalProfile.bowling_style} • Pos: {portalProfile.preferred_position}
              </p>
            )}

            <div className="mt-2 inline-block rounded-lg px-2.5 py-1 font-mono text-xs font-bold" style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--color-accent)' }}>
              Auction Base Price: {player.base_price} Cr
            </div>
          </div>
        </div>

        {player.rating && (
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              { label: 'OVR', val: player.rating.overall },
              { label: 'BAT', val: player.rating.batting },
              { label: 'BOWL', val: player.rating.bowling },
              { label: 'FIELD', val: player.rating.fielding },
            ].map((s) => (
              <div key={s.label} className="rounded-xl p-2.5" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                <div className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>{s.label}</div>
                <div className="font-mono text-lg font-black" style={{ color: 'var(--color-primary)' }}>{s.val ?? '—'}</div>
              </div>
            ))}
          </div>
        )}

        {perf && (
          <div className="rounded-2xl border p-4 space-y-2" style={{ borderColor: 'var(--border-card)', backgroundColor: 'var(--bg-elevated)' }}>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--color-primary)' }}>
              <Award className="h-4 w-4" /> Career Performance (Player Portal)
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs sm:grid-cols-6">
              <div><span style={{ color: 'var(--text-muted)' }}>Matches:</span> <strong className="font-mono">{perf.matches_played}</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>Runs:</span> <strong className="font-mono">{perf.total_runs}</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>SR:</span> <strong className="font-mono">{perf.strike_rate}</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>Wkts:</span> <strong className="font-mono">{perf.total_wickets}</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>Econ:</span> <strong className="font-mono">{perf.economy_rate}</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>MoM:</span> <strong className="font-mono">{perf.mom_awards}</strong></div>
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-5 py-2 text-xs font-bold uppercase text-white"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

