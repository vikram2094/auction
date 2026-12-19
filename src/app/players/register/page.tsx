'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Edit3,
  Upload,
  UserPlus,
} from 'lucide-react';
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

const STEPS = ['Personal Details', 'Cricket Info', 'Skill Ratings', 'Confirmation'];

export default function PlayerRegisterPage() {
  const { registerPlayerProfile, getMyPlayerProfile } = useAuctionStore();
  const existingProfile = getMyPlayerProfile();

  const [step, setStep] = useState(0);
  const [fullName, setFullName] = useState('');
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [age, setAge] = useState<string>('24');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');

  const [playingRole, setPlayingRole] = useState<PortalPlayingRole>('All-rounder');
  const [battingStyle, setBattingStyle] = useState<BattingStyle>('Right-hand');
  const [bowlingStyle, setBowlingStyle] = useState<BowlingStyle>('Right-arm medium');
  const [preferredPosition, setPreferredPosition] = useState<PreferredPosition>('Middle order');
  const [wicketkeeping, setWicketkeeping] = useState(false);
  const [experience, setExperience] = useState<PlayingExperience>('Intermediate');

  const [includeRatings, setIncludeRatings] = useState(true);
  const [batRating, setBatRating] = useState(7);
  const [bowlRating, setBowlRating] = useState(7);
  const [fieldRating, setFieldRating] = useState(7);
  const [wkRating, setWkRating] = useState(4);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdPlayerId, setCreatedPlayerId] = useState<string | null>(null);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file (PNG, JPG, WEBP).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Profile photo must be under 2 MB.');
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfilePhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const validateStep = (s: number): boolean => {
    setError(null);
    if (s === 0) {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return false;
      }
      if (!mobile.trim() || mobile.replace(/\D/g, '').length < 8) {
        setError('Please enter a valid mobile number (at least 8 digits).');
        return false;
      }
      const parsedAge = age ? Number(age) : null;
      if (parsedAge !== null && (parsedAge < 10 || parsedAge > 85)) {
        setError('Age must be between 10 and 85.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(3, s + 1));
  };

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    const res = await registerPlayerProfile({
      full_name: fullName,
      profile_photo: profilePhoto,
      age: age ? Number(age) : null,
      mobile,
      email: email.trim() || null,
      city,
      playing_role: playingRole,
      batting_style: battingStyle,
      bowling_style: bowlingStyle,
      preferred_position: preferredPosition,
      wicketkeeping: wicketkeeping || playingRole === 'Wicketkeeper',
      experience,
      batting_rating: includeRatings ? batRating : null,
      bowling_rating: includeRatings ? bowlRating : null,
      fielding_rating: includeRatings ? fieldRating : null,
      wicketkeeping_rating: includeRatings ? wkRating : null,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Registration failed.');
      return;
    }
    setCreatedPlayerId(res.playerId || 'TA-NEW');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <PlayerPortalNavbar />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-6">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
            Player Onboarding
          </span>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase tracking-wide text-white">
            PLAYER REGISTRATION
          </h1>
        </div>

        {existingProfile && !createdPlayerId ? (
          <div className="rounded-3xl border border-amber-500/30 bg-[#0d1117] p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">
              YOU ALREADY HAVE A REGISTERED PROFILE ({existingProfile.player_id})
            </h2>
            <p className="text-sm text-slate-400">
              Each account maintains one permanent player profile to prevent duplicates across auctions.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/players/dashboard"
                className="rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-black uppercase text-slate-950"
              >
                Go to Dashboard
              </Link>
              <Link
                href="/players/profile"
                className="rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-bold uppercase text-white"
              >
                Edit My Profile
              </Link>
            </div>
          </div>
        ) : createdPlayerId ? (
          <div className="rounded-3xl border border-emerald-500/40 bg-[#0d1117] p-8 text-center space-y-5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                Registration Complete
              </span>
              <h2 className="mt-1 font-display text-4xl font-extrabold text-white">
                WELCOME TO TURF AUCTION!
              </h2>
              <p className="mt-2 text-sm text-slate-300">Your Unique Player ID is:</p>
              <div className="mt-2 inline-block rounded-2xl border border-amber-500/40 bg-amber-500/15 px-6 py-2 font-mono text-3xl font-black tracking-widest text-amber-300">
                {createdPlayerId}
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href="/players/auctions"
                className="rounded-xl bg-amber-500 px-6 py-3 text-sm font-black uppercase text-slate-950"
              >
                Join an Auction Now
              </Link>
              <Link
                href="/players/dashboard"
                className="rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-bold uppercase text-white"
              >
                Open Player Dashboard
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Stepper */}
            <div className="mb-6 grid grid-cols-4 gap-2">
              {STEPS.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => idx < step && setStep(idx)}
                  className={`rounded-xl border px-2 py-2.5 text-center transition ${
                    idx === step
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                      : idx < step
                        ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                        : 'border-white/10 bg-[#0d1117] text-slate-500'
                  }`}
                >
                  <div className="font-mono text-[10px] font-bold">STEP {idx + 1}</div>
                  <div className="truncate text-xs font-bold">{label}</div>
                </button>
              ))}
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#0d1117] p-6 space-y-5">
              {/* STEP 1: PERSONAL DETAILS */}
              {step === 0 && (
                <div className="space-y-4">
                  <h2 className="font-display text-2xl font-bold uppercase text-white">
                    Step 1: Personal Details
                  </h2>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-[#141922] text-xs text-slate-400">
                      {profilePhoto ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={profilePhoto} alt="Preview" className="h-full w-full object-cover" />
                      ) : (
                        'Photo'
                      )}
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20">
                      <Upload className="h-4 w-4" />
                      Upload Profile Photo
                      <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Rohan Sharma"
                        className="w-full rounded-xl border border-white/10 bg-[#141922] px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
                        Mobile Number * (Private)
                      </label>
                      <input
                        type="tel"
                        required
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full rounded-xl border border-white/10 bg-[#141922] px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
                        Age
                      </label>
                      <input
                        type="number"
                        min={10}
                        max={85}
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-[#141922] px-3.5 py-2.5 font-mono text-sm text-white focus:border-emerald-500 focus:outline-none"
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
                        placeholder="e.g. Pune"
                        className="w-full rounded-xl border border-white/10 bg-[#141922] px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
                        Email (Optional, Private)
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-xl border border-white/10 bg-[#141922] px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: CRICKET INFORMATION */}
              {step === 1 && (
                <div className="space-y-4">
                  <h2 className="font-display text-2xl font-bold uppercase text-white">
                    Step 2: Cricket Information
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
                        Playing Role
                      </label>
                      <select
                        value={playingRole}
                        onChange={(e) => setPlayingRole(e.target.value as PortalPlayingRole)}
                        className="w-full rounded-xl border border-white/10 bg-[#141922] px-3 py-2.5 text-sm text-white"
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
                        value={battingStyle}
                        onChange={(e) => setBattingStyle(e.target.value as BattingStyle)}
                        className="w-full rounded-xl border border-white/10 bg-[#141922] px-3 py-2.5 text-sm text-white"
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
                        value={bowlingStyle}
                        onChange={(e) => setBowlingStyle(e.target.value as BowlingStyle)}
                        className="w-full rounded-xl border border-white/10 bg-[#141922] px-3 py-2.5 text-sm text-white"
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
                        Preferred Batting Position
                      </label>
                      <select
                        value={preferredPosition}
                        onChange={(e) => setPreferredPosition(e.target.value as PreferredPosition)}
                        className="w-full rounded-xl border border-white/10 bg-[#141922] px-3 py-2.5 text-sm text-white"
                      >
                        <option value="Opening">Opening</option>
                        <option value="Top order">Top order</option>
                        <option value="Middle order">Middle order</option>
                        <option value="Finisher">Finisher</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
                        Playing Experience
                      </label>
                      <select
                        value={experience}
                        onChange={(e) => setExperience(e.target.value as PlayingExperience)}
                        className="w-full rounded-xl border border-white/10 bg-[#141922] px-3 py-2.5 text-sm text-white"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                    </div>
                    <div className="flex items-end pb-2">
                      <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-200">
                        <input
                          type="checkbox"
                          checked={wicketkeeping}
                          onChange={(e) => setWicketkeeping(e.target.checked)}
                          className="h-4 w-4 rounded accent-emerald-500"
                        />
                        Wicketkeeping Ability
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: SKILL RATINGS */}
              {step === 2 && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-2xl font-bold uppercase text-white">
                      Step 3: Self Skill Ratings (1–10)
                    </h2>
                    <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                      <input
                        type="checkbox"
                        checked={includeRatings}
                        onChange={(e) => setIncludeRatings(e.target.checked)}
                        className="h-4 w-4 rounded accent-emerald-500"
                      />
                      Include Self Ratings (Optional)
                    </label>
                  </div>
                  <p className="text-xs text-slate-400">
                    Auction hosts can override these ratings after approving your registration.
                  </p>

                  {includeRatings && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {[
                        { label: 'Batting', val: batRating, set: setBatRating, accent: 'accent-emerald-500' },
                        { label: 'Bowling', val: bowlRating, set: setBowlRating, accent: 'accent-sky-400' },
                        { label: 'Fielding', val: fieldRating, set: setFieldRating, accent: 'accent-amber-400' },
                        { label: 'Wicketkeeping', val: wkRating, set: setWkRating, accent: 'accent-purple-400' },
                      ].map((r) => (
                        <div key={r.label} className="rounded-xl bg-[#141922] p-4 ring-1 ring-white/5">
                          <div className="mb-2 flex justify-between text-xs font-bold uppercase">
                            <span className="text-slate-300">{r.label}</span>
                            <span className="font-mono text-amber-400">{r.val} / 10</span>
                          </div>
                          <input
                            type="range"
                            min={1}
                            max={10}
                            value={r.val}
                            onChange={(e) => r.set(Number(e.target.value))}
                            className={`w-full ${r.accent}`}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* STEP 4: CONFIRMATION */}
              {step === 3 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl font-bold uppercase text-white">
                      Step 4: Confirm Your Profile
                    </h2>
                    <button
                      type="button"
                      onClick={() => setStep(0)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-amber-400 hover:underline"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit Details
                    </button>
                  </div>

                  <PlayerRegistrationCard
                    showPrivate
                    profile={{
                      id: 'preview',
                      user_id: 'preview',
                      player_id: 'TA-AUTO',
                      full_name: fullName || 'Player',
                      profile_photo: profilePhoto,
                      age: age ? Number(age) : null,
                      mobile,
                      email: email || null,
                      city,
                      playing_role: playingRole,
                      batting_style: battingStyle,
                      bowling_style: bowlingStyle,
                      preferred_position: preferredPosition,
                      wicketkeeping: wicketkeeping || playingRole === 'Wicketkeeper',
                      experience,
                      batting_rating: includeRatings ? batRating : null,
                      bowling_rating: includeRatings ? bowlRating : null,
                      fielding_rating: includeRatings ? fieldRating : null,
                      wicketkeeping_rating: includeRatings ? wkRating : null,
                      created_at: '',
                      updated_at: '',
                    }}
                  />
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
                  {error}
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex items-center justify-between border-t border-white/10 pt-4">
                <button
                  type="button"
                  disabled={step === 0}
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-slate-200 disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" /> Back
                </button>

                {step < 3 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-black uppercase text-slate-950 hover:bg-emerald-400"
                  >
                    Next <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmit}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-black uppercase text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400 disabled:opacity-50"
                  >
                    <UserPlus className="h-4 w-4" />
                    {submitting ? 'Submitting...' : 'Complete Registration'}
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

