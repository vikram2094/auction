'use client';

import React, { useEffect, useState } from 'react';
import { Award, Check, Search, TrendingUp, UserPlus, X } from 'lucide-react';
import { useAuctionStore } from '@/lib/store';
import { getInitials } from '@/components/PlayerProfile';
import { computePlayerPerformance, computeRankings } from '../../../shared/shared-utilities';

export function ImportRegisteredPlayersModal({
  open,
  onClose,
  roomCode,
  existingProfileIds,
}: {
  open: boolean;
  onClose: () => void;
  roomCode: string;
  existingProfileIds: Set<string>;
}) {
  const {
    searchPublicPlayerProfiles,
    importRegisteredPlayers,
    playerProfiles,
    refreshPlayerProfilesFromPortal,
  } = useAuctionStore();
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      refreshPlayerProfilesFromPortal();
    }
  }, [open, refreshPlayerProfilesFromPortal]);

  if (!open) return null;

  const results = searchPublicPlayerProfiles(query);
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
  const rankings = computeRankings(playerProfiles, matchStats);
  const rankMap = new Map(rankings.map((r) => [r.player_profile_id, r]));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleImport = async () => {
    setError(null);
    const res = await importRegisteredPlayers(roomCode, selectedIds);
    if (!res.ok) {
      setError(res.error || 'Import failed.');
      return;
    }
    setSelectedIds([]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="broadcast-card flex max-h-[88vh] w-full max-w-4xl flex-col rounded-3xl p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide">
              IMPORT PLAYERS FROM PLAYER PORTAL
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Search by Player ID (e.g. TA-1042) or name. Displays verified cricket profile &amp; career stats.
            </p>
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

        <div className="relative mb-4">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Player ID (TA-1042) or name..."
            className="w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm focus:outline-none"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-card)',
              color: 'var(--text-primary)',
            }}
          />
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto pr-1">
          {results.length === 0 ? (
            <div
              className="rounded-xl border border-dashed p-8 text-center text-xs"
              style={{ borderColor: 'var(--border-card)', color: 'var(--text-muted)' }}
            >
              {query
                ? `No registered players match "${query}".`
                : 'No players registered in Player Portal yet. Register players in Player Portal first, then import them here.'}
            </div>
          ) : (
            results.map((p) => {
              const alreadyIn = existingProfileIds.has(p.id);
              const isSelected = selectedIds.includes(p.id);
              const perf = computePlayerPerformance(p.id, matchStats);
              const rank = rankMap.get(p.id);
              const recent = matchStats.filter((m: { player_profile_id: string }) => m.player_profile_id === p.id)[0];

              return (
                <div
                  key={p.id}
                  onClick={() => !alreadyIn && toggleSelect(p.id)}
                  className={`flex cursor-pointer flex-col gap-3 rounded-2xl border p-4 transition ${
                    alreadyIn ? 'cursor-not-allowed opacity-55' : ''
                  }`}
                  style={{
                    borderColor: isSelected ? 'var(--color-primary)' : 'var(--border-card)',
                    backgroundColor: isSelected ? 'rgba(38, 117, 245, 0.12)' : 'var(--bg-elevated)',
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl font-display text-lg font-extrabold text-white"
                        style={{ background: 'linear-gradient(135deg, #2675F5 0%, #101C35 100%)' }}
                      >
                        {p.profile_photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.profile_photo} alt={p.full_name} className="h-full w-full object-cover" />
                        ) : (
                          getInitials(p.full_name)
                        )}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="rounded px-1.5 py-0.5 font-mono text-[11px] font-bold text-white"
                            style={{ backgroundColor: 'var(--color-primary)' }}
                          >
                            {p.player_id}
                          </span>
                          <span className="font-semibold">{p.full_name}</span>
                          <span className="text-xs font-semibold" style={{ color: 'var(--color-accent)' }}>
                            • {p.playing_role}
                          </span>
                          {rank && (
                            <span
                              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold"
                              style={{ backgroundColor: 'rgba(81, 200, 245, 0.15)', color: 'var(--color-accent)' }}
                            >
                              <Award className="h-3 w-3" /> #{rank.rank_position} ({rank.tier})
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {p.batting_style} Bat • {p.bowling_style} • {p.preferred_position} • {p.city || 'Turf'}
                        </div>
                      </div>
                    </div>

                    <div>
                      {alreadyIn ? (
                        <span className="rounded-lg px-2.5 py-1 text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                          Already Added
                        </span>
                      ) : (
                        <div
                          className="flex h-7 w-7 items-center justify-center rounded-lg border"
                          style={{
                            borderColor: isSelected ? 'var(--color-primary)' : 'var(--border-card)',
                            backgroundColor: isSelected ? 'var(--color-primary)' : 'transparent',
                            color: isSelected ? '#FFFFFF' : 'transparent',
                          }}
                        >
                          <Check className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-xl p-2.5 text-[11px] sm:grid-cols-6" style={{ backgroundColor: 'var(--bg-surface)' }}>
                    <div><span style={{ color: 'var(--text-muted)' }}>Matches:</span> <strong className="font-mono">{perf.matches_played}</strong></div>
                    <div><span style={{ color: 'var(--text-muted)' }}>Runs:</span> <strong className="font-mono" style={{ color: 'var(--color-primary)' }}>{perf.total_runs}</strong></div>
                    <div><span style={{ color: 'var(--text-muted)' }}>SR:</span> <strong className="font-mono" style={{ color: 'var(--color-accent)' }}>{perf.strike_rate}</strong></div>
                    <div><span style={{ color: 'var(--text-muted)' }}>Wkts:</span> <strong className="font-mono text-sky-400">{perf.total_wickets}</strong></div>
                    <div><span style={{ color: 'var(--text-muted)' }}>Econ:</span> <strong className="font-mono">{perf.economy_rate}</strong></div>
                    <div><span style={{ color: 'var(--text-muted)' }}>MoM:</span> <strong className="font-mono" style={{ color: 'var(--color-primary)' }}>{perf.mom_awards}</strong></div>
                  </div>

                  {recent && (
                    <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      <TrendingUp className="h-3.5 w-3.5" style={{ color: 'var(--color-accent)' }} />
                      <span>
                        Recent ({recent.match_name}):{' '}
                        <strong>{recent.runs_scored}({recent.balls_faced}) • {recent.wickets_taken} wkts</strong>
                      </span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {error && (
          <div className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-400">
            {error}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between border-t pt-4" style={{ borderColor: 'var(--border-card)' }}>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{selectedIds.length} player(s) selected</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border px-4 py-2 text-xs font-bold"
              style={{ borderColor: 'var(--border-card)' }}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={handleImport}
              className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-black uppercase text-white disabled:opacity-40"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              <UserPlus className="h-4 w-4" />
              Import Selected ({selectedIds.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
