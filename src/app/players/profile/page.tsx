'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Save } from 'lucide-react';
import { PlayerPortalNavbar } from '@/components/players/PlayerPortalNavbar';
import { PlayerRegistrationCard } from '@/components/players/PlayerRegistrationCard';
import { useAuctionStore } from '@/lib/store';
import type {
  BattingStyle,
  BowlingStyle,
  PlayingExperience,
  PortalPlayingRole,
  PreferredPosition,
} from '@/types/auction';

export default function PlayerProfilePage() {
  const { getMyPlayerProfile, updatePlayerProfile, hydrated } = useAuctionStore();
  const profile = getMyPlayerProfile();

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [city, setCity] = useState(profile?.city ?? '');
  const [mobile, setMobile] = useState(profile?.mobile ?? '');
  const [role, setRole] = useState<PortalPlayingRole>(profile?.playing_role ?? 'All-rounder');
  const [batStyle, setBatStyle] = useState<BattingStyle>(profile?.batting_style ?? 'Right-hand');
  const [bowlStyle, setBowlStyle] = useState<BowlingStyle>(profile?.bowling_style ?? 'Right-arm medium');
  const [position, setPosition] = useState<PreferredPosition>(profile?.preferred_position ?? 'Middle order');
  const [experience, setExperience] = useState<PlayingExperience>(profile?.experience ?? 'Intermediate');
  const [wk, setWk] = useState(profile?.wicketkeeping ?? false);
  const [bat, setBat] = useState(profile?.batting_rating ?? 7);
  const [bowl, setBowl] = useState(profile?.bowling_rating ?? 7);
  const [field, setField] = useState(profile?.fielding_rating ?? 7);
  const [wkRate, setWkRate] = useState(profile?.wicketkeeping_rating ?? 4);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setError(null);
    setSaved(false);
    const res = await updatePlayerProfile(profile.id, {
      full_name: fullName || profile.full_name,
      city,
      mobile: mobile || profile.mobile,
      playing_role: role,
      batting_style: batStyle,
      bowling_style: bowlStyle,
      preferred_position: position,
      experience,
      wicketkeeping: wk,
      batting_rating: bat,
      bowling_rating: bowl,
      fielding_rating: field,
      wicketkeeping_rating: wkRate,
    });
    if (!res.ok) {
      setError(res.error || 'Could not update profile.');
    } else {
      setSaved(true);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <PlayerPortalNavbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 space-y-6">
        <h1 className="font-display text-4xl font-extrabold uppercase text-white">
          MY CRICKET PROFILE
        </h1>

        {!hydrated ? (
          <div className="text-slate-400">Loading profile...</div>
        ) : !profile ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-[#0d1117] p-8 text-center space-y-3">
            <p className="text-sm text-slate-400">You have not registered a player profile yet.</p>
            <Link
              href="/players/register"
              className="inline-block rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-black uppercase text-slate-950"
            >
              Register Now
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <PlayerRegistrationCard profile={profile} showPrivate />
            </div>

            <form
              onSubmit={handleSave}
              className="rounded-2xl border border-white/10 bg-[#0d1117] p-6 space-y-4 lg:col-span-7"
            >
              <h2 className="font-display text-2xl font-bold uppercase text-white">
                Edit Profile &amp; Skills
              </h2>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={fullName || profile.full_name}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#141922] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
                    Mobile (Private)
                  </label>
                  <input
                    type="text"
                    value={mobile || profile.mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#141922] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={profile.city}
                    className="w-full rounded-xl border border-white/10 bg-[#141922] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
                    Playing Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as PortalPlayingRole)}
                    className="w-full rounded-xl border border-white/10 bg-[#141922] px-3 py-2 text-sm text-white"
                  >
                    <option value="Batsman">Batsman</option>
                    <option value="Bowler">Bowler</option>
                    <option value="All-rounder">All-rounder</option>
                    <option value="Wicketkeeper">Wicketkeeper</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
                    Batting Style
                  </label>
                  <select
                    value={batStyle}
                    onChange={(e) => setBatStyle(e.target.value as BattingStyle)}
                    className="w-full rounded-xl border border-white/10 bg-[#141922] px-3 py-2 text-sm text-white"
                  >
                    <option value="Right-hand">Right-hand</option>
                    <option value="Left-hand">Left-hand</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
                    Bowling Style
                  </label>
                  <select
                    value={bowlStyle}
                    onChange={(e) => setBowlStyle(e.target.value as BowlingStyle)}
                    className="w-full rounded-xl border border-white/10 bg-[#141922] px-3 py-2 text-sm text-white"
                  >
                    <option value="Right-arm fast">Right-arm fast</option>
                    <option value="Left-arm fast">Left-arm fast</option>
                    <option value="Right-arm medium">Right-arm medium</option>
                    <option value="Left-arm medium">Left-arm medium</option>
                    <option value="Right-arm spin">Right-arm spin</option>
                    <option value="Left-arm spin">Left-arm spin</option>
                    <option value="Not applicable">Not applicable</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
                    Preferred Position
                  </label>
                  <select
                    value={position}
                    onChange={(e) => setPosition(e.target.value as PreferredPosition)}
                    className="w-full rounded-xl border border-white/10 bg-[#141922] px-3 py-2 text-sm text-white"
                  >
                    <option value="Opening">Opening</option>
                    <option value="Top order">Top order</option>
                    <option value="Middle order">Middle order</option>
                    <option value="Finisher">Finisher</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
                    Experience
                  </label>
                  <select
                    value={experience}
                    onChange={(e) => setExperience(e.target.value as PlayingExperience)}
                    className="w-full rounded-xl border border-white/10 bg-[#141922] px-3 py-2 text-sm text-white"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: 'Bat', val: bat, set: setBat },
                  { label: 'Bowl', val: bowl, set: setBowl },
                  { label: 'Field', val: field, set: setField },
                  { label: 'WK', val: wkRate, set: setWkRate },
                ].map((s) => (
                  <div key={s.label}>
                    <label className="mb-1 block text-[11px] font-bold uppercase text-slate-400">
                      {s.label} ({s.val}/10)
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={s.val}
                      onChange={(e) => s.set(Number(e.target.value))}
                      className="w-full accent-emerald-500"
                    />
                  </div>
                ))}
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={wk}
                  onChange={(e) => setWk(e.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-500"
                />
                Wicketkeeping Ability
              </label>

              {error && (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {error}
                </div>
              )}

              {saved && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" /> Profile updated!
                </div>
              )}

              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-black uppercase text-slate-950 hover:bg-emerald-400"
              >
                <Save className="h-4 w-4" /> Save Changes
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

