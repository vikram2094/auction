'use client';

import React, { useState } from 'react';
import { Check, Search, UserPlus, X } from 'lucide-react';
import { useAuctionStore } from '@/lib/store';
import { getInitials } from '@/components/PlayerProfile';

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
  const { searchPublicPlayerProfiles, importRegisteredPlayers } = useAuctionStore();
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const results = searchPublicPlayerProfiles(query);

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
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-3xl border border-white/15 bg-[#0d1117] p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-white">
              IMPORT REGISTERED PLAYERS
            </h2>
            <p className="text-xs text-slate-400">
              Search by Player ID (e.g. TA-1042), name, city, or role. Mobile numbers remain private.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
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
            className="w-full rounded-xl border border-white/10 bg-[#141922] py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
          {results.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 p-8 text-center text-xs text-slate-500">
              No registered players match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((p) => {
              const alreadyIn = existingProfileIds.has(p.id);
              const isSelected = selectedIds.includes(p.id);
              return (
                <div
                  key={p.id}
                  onClick={() => !alreadyIn && toggleSelect(p.id)}
                  className={`flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                    alreadyIn
                      ? 'cursor-not-allowed border-white/5 bg-[#11151d] opacity-55'
                      : isSelected
                        ? 'border-emerald-500 bg-emerald-500/15'
                        : 'border-white/10 bg-[#141922] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-emerald-500/25 to-amber-500/20 font-display text-lg font-extrabold text-white">
                      {p.profile_photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.profile_photo} alt={p.full_name} className="h-full w-full object-cover" />
                      ) : (
                        getInitials(p.full_name)
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                          {p.player_id}
                        </span>
                        <span className="font-semibold text-white">{p.full_name}</span>
                        <span className="text-xs text-emerald-400">• {p.playing_role}</span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400">
                        {p.batting_style} Bat • {p.bowling_style} • {p.preferred_position} •{' '}
                        {p.city || 'Turf Player'}
                        {p.batting_rating != null && (
                          <span className="ml-2 font-mono text-amber-300">
                            BAT {p.batting_rating}/10 • BOWL {p.bowling_rating ?? '-'}/10
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    {alreadyIn ? (
                      <span className="rounded-lg bg-white/5 px-2.5 py-1 text-[11px] font-bold text-slate-400">
                        Already Added
                      </span>
                    ) : (
                      <div
                        className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
                          isSelected
                            ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                            : 'border-white/20 bg-white/5 text-transparent'
                        }`}
                      >
                        <Check className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {error && (
          <div className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
          <span className="text-xs text-slate-400">{selectedIds.length} player(s) selected</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-300"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={handleImport}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-5 py-2 text-xs font-black uppercase text-slate-950 disabled:opacity-40"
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

