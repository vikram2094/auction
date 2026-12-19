'use client';

import React from 'react';
import { Award, MapPin, Shield } from 'lucide-react';
import type { PlayerPerformanceSummary, PlayerProfileRecord } from '../../../shared/database-types';

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function PlayerCard({
  profile,
  performance,
  showPrivate = false,
}: {
  profile: PlayerProfileRecord;
  performance?: PlayerPerformanceSummary | null;
  showPrivate?: boolean;
}) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-b from-[#141b26] via-[#0d1117] to-[#080b10] p-6 shadow-2xl">
      <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-amber-500 via-emerald-400 to-amber-500" />

      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="relative mx-auto flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/30 to-amber-500/20 font-display text-3xl font-black text-white ring-2 ring-amber-400/40 sm:mx-0">
          {profile.profile_photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.profile_photo}
              alt={profile.full_name}
              className="h-full w-full rounded-2xl object-cover"
            />
          ) : (
            getInitials(profile.full_name)
          )}
          <span className="absolute -bottom-2.5 rounded-lg bg-amber-500 px-2 py-0.5 font-mono text-[11px] font-black text-slate-950 shadow">
            {profile.player_id}
          </span>
        </div>

        <div className="flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-500/30">
              <Shield className="h-3 w-3" />
              {profile.playing_role}
            </span>
            <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300 ring-1 ring-white/10">
              {profile.experience}
            </span>
            {profile.wicketkeeping && (
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300 ring-1 ring-amber-500/30">
                Wicketkeeper
              </span>
            )}
          </div>

          <h3 className="mt-2 font-display text-3xl font-extrabold uppercase tracking-wide text-white">
            {profile.full_name}
          </h3>

          <div className="mt-1 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-400 sm:justify-start">
            {profile.city && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                {profile.city}
              </span>
            )}
            <span>{profile.batting_style} Bat</span>
            {profile.bowling_style !== 'Not applicable' && <span>{profile.bowling_style}</span>}
          </div>

          {showPrivate && (
            <div className="mt-2 flex flex-wrap items-center justify-center gap-3 font-mono text-[11px] text-slate-400 sm:justify-start">
              <span>Mobile: {profile.mobile}</span>
              {profile.email && <span>Email: {profile.email}</span>}
            </div>
          )}
        </div>
      </div>

      {/* Ratings */}
      <div className="mt-5 grid grid-cols-4 gap-2 rounded-2xl bg-[#090d13] p-3 ring-1 ring-white/10">
        {[
          { label: 'BAT', val: profile.batting_rating, color: 'text-emerald-400' },
          { label: 'BOWL', val: profile.bowling_rating, color: 'text-sky-400' },
          { label: 'FIELD', val: profile.fielding_rating, color: 'text-amber-400' },
          { label: 'WK', val: profile.wicketkeeping_rating, color: 'text-purple-400' },
        ].map((s) => (
          <div key={s.label} className="rounded-xl bg-[#111722] p-2 text-center">
            <div className="text-[10px] font-bold uppercase text-slate-500">{s.label}</div>
            <div className={`font-mono text-base font-black ${s.color}`}>
              {s.val != null ? `${s.val}/10` : '—'}
            </div>
          </div>
        ))}
      </div>

      {performance && (
        <div className="mt-3 grid grid-cols-4 gap-2 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-center">
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400">Matches</div>
            <div className="font-mono text-sm font-black text-white">{performance.matches_played}</div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400">Runs</div>
            <div className="font-mono text-sm font-black text-emerald-400">{performance.total_runs}</div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400">Wickets</div>
            <div className="font-mono text-sm font-black text-sky-400">{performance.total_wickets}</div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400">MoM</div>
            <div className="inline-flex items-center gap-1 font-mono text-sm font-black text-amber-400">
              <Award className="h-3.5 w-3.5" /> {performance.mom_awards}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

