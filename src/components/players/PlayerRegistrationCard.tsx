'use client';

import React from 'react';
import { Award, MapPin, Shield } from 'lucide-react';
import type { PlayerProfileRecord, PublicPlayerProfile } from '@/types/auction';
import { getInitials } from '@/components/PlayerProfile';

export function PlayerRegistrationCard({
  profile,
  showPrivate = false,
}: {
  profile: PlayerProfileRecord | PublicPlayerProfile;
  showPrivate?: boolean;
}) {
  const fullProfile = showPrivate ? (profile as PlayerProfileRecord) : null;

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
            {profile.age && <span>Age: {profile.age}</span>}
            <span>{profile.batting_style} Bat</span>
            {profile.bowling_style !== 'Not applicable' && <span>{profile.bowling_style}</span>}
          </div>

          {fullProfile && (
            <div className="mt-2 flex flex-wrap items-center justify-center gap-3 font-mono text-[11px] text-slate-400 sm:justify-start">
              <span>Mobile: {fullProfile.mobile}</span>
              {fullProfile.email && <span>Email: {fullProfile.email}</span>}
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2.5 rounded-2xl bg-[#090d13] p-3.5 ring-1 ring-white/10 sm:grid-cols-4">
        {[
          { label: 'Batting', val: profile.batting_rating, color: 'bg-emerald-400' },
          { label: 'Bowling', val: profile.bowling_rating, color: 'bg-sky-400' },
          { label: 'Fielding', val: profile.fielding_rating, color: 'bg-amber-400' },
          { label: 'Keeping', val: profile.wicketkeeping_rating, color: 'bg-purple-400' },
        ].map((s) => (
          <div key={s.label} className="rounded-xl bg-[#111722] p-2.5">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span>{s.label}</span>
              <Award className="h-3 w-3 text-slate-500" />
            </div>
            <div className="mt-1 font-mono text-lg font-black text-white">
              {s.val != null ? `${s.val}/10` : '—'}
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full ${s.color}`}
                style={{ width: `${(s.val ?? 0) * 10}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
        <span>Preferred Position: <strong className="text-slate-200">{profile.preferred_position}</strong></span>
        <span className="font-mono text-emerald-400">VERIFIED PLAYER CARD</span>
      </div>
    </div>
  );
}

