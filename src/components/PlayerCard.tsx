'use client';

import React from 'react';
import { Crown, Flame, Shield } from 'lucide-react';
import type { PlayerWithDetails, Team } from '@/types/auction';
import { getInitials } from '@/components/PlayerProfile';

export function PlayerCard({
  player,
  currentBid,
  highestTeam,
  statusOverlay,
  tvMode = false,
}: {
  player: PlayerWithDetails;
  currentBid: number;
  highestTeam: Team | null;
  statusOverlay?: 'sold' | 'unsold' | null;
  tvMode?: boolean;
}) {
  const r = player.rating;
  const displayBid = currentBid > 0 ? currentBid : player.base_price;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-b from-[#141b26] via-[#0d1117] to-[#090c11] p-6 shadow-2xl">
      {/* Top Broadcast Accent Strip */}
      <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-emerald-500 via-amber-400 to-emerald-500" />

      {/* SOLD / UNSOLD Stamp */}
      {statusOverlay && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/55 backdrop-blur-[2px]">
          <div
            className={`animate-sold-stamp rounded-2xl border-4 px-8 py-4 font-display text-5xl font-black tracking-[0.2em] shadow-2xl sm:text-6xl ${
              statusOverlay === 'sold'
                ? 'border-amber-400 bg-amber-500/20 text-amber-300 shadow-amber-500/30'
                : 'border-red-500 bg-red-500/20 text-red-400 shadow-red-500/30'
            }`}
          >
            {statusOverlay === 'sold' ? 'SOLD!' : 'UNSOLD'}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-6 md:flex-row md:items-center">
        {/* Player Avatar / Spotlight */}
        <div className="relative mx-auto flex shrink-0 flex-col items-center md:mx-0">
          <div
            className={`relative flex items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-500/30 via-[#182230] to-amber-500/25 font-display font-extrabold text-white ring-2 ring-amber-400/40 shadow-xl ${
              tvMode ? 'h-44 w-44 text-6xl' : 'h-32 w-32 text-4xl sm:h-36 sm:w-36 sm:text-5xl'
            }`}
          >
            {player.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={player.avatar_url} alt={player.name} className="h-full w-full rounded-3xl object-cover" />
            ) : (
              getInitials(player.name)
            )}
            {r?.overall != null && (
              <div className="absolute -bottom-3 rounded-xl bg-amber-500 px-3 py-0.5 font-mono text-sm font-black text-slate-950 shadow-lg">
                OVR {r.overall}
              </div>
            )}
          </div>
        </div>

        {/* Player Identity & Ratings */}
        <div className="flex-1 text-center md:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-500/30">
              <Shield className="h-3.5 w-3.5" />
              {player.playing_style}
            </span>
            {player.is_wicketkeeper && (
              <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-300 ring-1 ring-amber-500/30">
                Wicketkeeper
              </span>
            )}
            <span className="rounded-full bg-white/5 px-3 py-1 font-mono text-xs font-semibold text-slate-300 ring-1 ring-white/10">
              Base: {player.base_price} Cr
            </span>
          </div>

          <h2
            className={`mt-3 font-display font-extrabold uppercase tracking-wide text-white ${
              tvMode ? 'text-5xl sm:text-6xl' : 'text-3xl sm:text-4xl'
            }`}
          >
            {player.name}
          </h2>

          {r ? (
            <div className="mt-4 grid grid-cols-4 gap-2.5">
              {[
                { label: 'Batting', val: r.batting, bar: 'bg-emerald-400' },
                { label: 'Bowling', val: r.bowling, bar: 'bg-sky-400' },
                { label: 'Fielding', val: r.fielding, bar: 'bg-amber-400' },
                { label: 'Keeping', val: r.wicketkeeping, bar: 'bg-purple-400' },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl bg-[#0a0e14] p-2.5 ring-1 ring-white/10">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {stat.label}
                  </div>
                  <div className="mt-0.5 font-mono text-lg font-extrabold text-white">
                    {stat.val ?? '—'}
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full ${stat.bar}`}
                      style={{ width: `${Math.min(100, stat.val ?? 0)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-xs uppercase tracking-widest text-slate-500">
              Unrated Player — Open Bidding
            </p>
          )}
        </div>
      </div>

      {/* Live Bid Banner */}
      <div className="mt-6 grid gap-3 rounded-2xl border border-amber-500/25 bg-[#090d13] p-4 sm:grid-cols-2">
        <div className="flex items-center justify-between sm:block">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-slate-400">
            <Flame className="h-4 w-4 text-amber-400" />
            {currentBid > 0 ? 'Current Highest Bid' : 'Opening Base Price'}
          </div>
          <div className="mt-1 font-mono text-3xl font-black text-amber-400 sm:text-4xl">
            {displayBid} <span className="text-sm font-bold text-amber-200/70">CREDITS</span>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-slate-400">
              Highest Bidding Team
            </div>
            {highestTeam ? (
              <div className="mt-1 flex items-center gap-2">
                <span
                  className="inline-block h-3.5 w-3.5 rounded-full ring-2 ring-white/20"
                  style={{ backgroundColor: highestTeam.color_hex }}
                />
                <span className="font-display text-2xl font-bold tracking-wide text-white">
                  {highestTeam.name}
                </span>
              </div>
            ) : (
              <div className="mt-1 text-sm font-semibold text-slate-500">No bids placed yet</div>
            )}
          </div>
          {highestTeam && <Crown className="h-7 w-7 text-amber-400" />}
        </div>
      </div>
    </div>
  );
}

