'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Camera, CheckCircle2, Trash2, Upload, UserPlus } from 'lucide-react';
import { PortalNavbar } from '@/components/PortalNavbar';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { PlayerIdentityCard, getInitials } from '@/components/PlayerIdentityCard';
import { usePortalStore } from '@/lib/portal-store';
import { deletePlayerPhotoFromStorage, uploadPlayerPhoto } from '@/lib/photo-upload';
import type {
  BattingStyle,
  BowlingStyle,
  PlayingExperience,
  PortalPlayingRole,
  PreferredPosition,
} from '../../../../../shared/database-types';

const STEPS = ['Personal Details', 'Cricket Info', 'Skill Ratings', 'Confirmation'];

export default function PortalRegisterPage() {
  const { registerProfile, myProfile } = usePortalStore();
  const [step, setStep] = useState(0);
  const [fullName, setFullName] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [age, setAge] = useState('24');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');

  const [role, setRole] = useState<PortalPlayingRole>('All-rounder');
  const [batStyle, setBatStyle] = useState<BattingStyle>('Right-hand');
  const [bowlStyle, setBowlStyle] = useState<BowlingStyle>('Right-arm medium');
  const [position, setPosition] = useState<PreferredPosition>('Middle order');
  const [wk, setWk] = useState(false);
  const [experience, setExperience] = useState<PlayingExperience>('Intermediate');

  const [includeRatings, setIncludeRatings] = useState(true);
  const [batRate, setBatRate] = useState(7);
  const [bowlRate, setBowlRate] = useState(7);
  const [fieldRate, setFieldRate] = useState(7);
  const [wkRate, setWkRate] = useState(4);
  const [auctionBasePrice, setAuctionBasePrice] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [photoProgress, setPhotoProgress] = useState<number | null>(null);
  const [photoSuccess, setPhotoSuccess] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setPhotoSuccess(null);
    setPhotoProgress(10);

    const res = await uploadPlayerPhoto(file, (pct) => setPhotoProgress(pct));
    setPhotoProgress(null);
    if (!res.ok || !res.url) {
      setError(res.error || 'Failed to upload photo.');
      return;
    }
    if (photo) {
      await deletePlayerPhotoFromStorage(photo);
    }
    setPhoto(res.url);
    setPhotoSuccess('Photo uploaded and ready!');
  };

  const handleRemovePhoto = async () => {
    if (photo) {
      await deletePlayerPhotoFromStorage(photo);
    }
    setPhoto(null);
    setPhotoSuccess(null);
  };

  const nextStep = () => {
    setError(null);
    if (step === 0 && (!fullName.trim() || mobile.replace(/\D/g, '').length < 8)) {
      setError('Full name and a valid mobile number (8+ digits) are required.');
      return;
    }
    if (step === 2 && auctionBasePrice.trim() !== '') {
      const bp = Number(auctionBasePrice);
      if (!Number.isFinite(bp) || bp <= 0) {
        setError('Auction base price must be a positive number greater than ₹0.');
        return;
      }
    }
    setStep((s) => Math.min(3, s + 1));
  };

  const handleSubmit = async () => {
    setError(null);
    const parsedBp = auctionBasePrice.trim() ? Number(auctionBasePrice) : null;
    if (parsedBp !== null && (!Number.isFinite(parsedBp) || parsedBp <= 0)) {
      setError('Auction base price must be greater than ₹0.');
      return;
    }
    const res = await registerProfile({
      full_name: fullName,
      profile_photo: photo,
      age: age ? Number(age) : null,
      mobile,
      email: email.trim() || null,
      city,
      playing_role: role,
      batting_style: batStyle,
      bowling_style: bowlStyle,
      preferred_position: position,
      wicketkeeping: wk || role === 'Wicketkeeper',
      experience,
      batting_rating: includeRatings ? batRate : null,
      bowling_rating: includeRatings ? bowlRate : null,
      fielding_rating: includeRatings ? fieldRate : null,
      wicketkeeping_rating: includeRatings ? wkRate : null,
      auction_base_price: parsedBp,
    });
    if (!res.ok) {
      setError(res.error || 'Registration failed.');
      return;
    }
    setCreatedId(res.playerId ?? 'TA-NEW');
  };

  const previewProfile = {
    id: 'preview',
    user_id: 'preview',
    player_id: createdId ?? 'TA-PREVIEW',
    full_name: fullName || 'Your Name',
    profile_photo: photo,
    age: age ? Number(age) : null,
    mobile,
    email: email || null,
    city: city || 'Your City',
    playing_role: role,
    batting_style: batStyle,
    bowling_style: bowlStyle,
    preferred_position: position,
    wicketkeeping: wk || role === 'Wicketkeeper',
    experience,
    batting_rating: includeRatings ? batRate : null,
    bowling_rating: includeRatings ? bowlRate : null,
    fielding_rating: includeRatings ? fieldRate : null,
    wicketkeeping_rating: includeRatings ? wkRate : null,
    created_at: '',
    updated_at: '',
  };

  const inputStyle = {
    backgroundColor: 'var(--bg-elevated)',
    borderColor: 'var(--border-card)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="min-h-screen flex flex-col">
      <PortalNavbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-6">
          <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--color-accent)' }}>
            Player Onboarding
          </span>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase">
            CREATE YOUR PLAYER IDENTITY
          </h1>
        </div>

        {myProfile && !createdId ? (
          <div className="tech-card rounded-3xl p-8 space-y-4">
            <h2 className="font-display text-2xl font-bold">
              ALREADY REGISTERED ({myProfile.player_id})
            </h2>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Your account already has an active player identity card.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/player-portal/dashboard"
                className="rounded-xl px-5 py-2.5 text-xs font-black uppercase text-white"
                style={{ backgroundColor: 'var(--color-primary)' }}
              >
                Open Dashboard
              </Link>
              <Link
                href="/player-portal/profile"
                className="rounded-xl border px-5 py-2.5 text-xs font-bold uppercase"
                style={{ borderColor: 'var(--border-card)' }}
              >
                Edit Profile
              </Link>
            </div>
          </div>
        ) : createdId ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="tech-card rounded-3xl p-8 text-center space-y-5"
          >
            <CheckCircle2 className="mx-auto h-12 w-12" style={{ color: 'var(--color-primary)' }} />
            <h2 className="font-display text-4xl font-extrabold uppercase">
              IDENTITY GENERATED!
            </h2>
            <div
              className="inline-block rounded-2xl px-6 py-2 font-mono text-3xl font-black text-white"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              {createdId}
            </div>
            <div className="mx-auto max-w-xl text-left">
              <PlayerIdentityCard profile={previewProfile} />
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href="/player-portal/dashboard"
                className="rounded-xl px-6 py-3 text-xs font-black uppercase text-white"
                style={{ backgroundColor: 'var(--color-primary)' }}
              >
                Go to Dashboard
              </Link>
              <Link
                href="/player-portal/performance"
                className="rounded-xl border px-6 py-3 text-xs font-black uppercase"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--color-primary)' }}
              >
                Log Match Stats
              </Link>
            </div>
          </motion.div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-4 gap-2">
                {STEPS.map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => idx < step && setStep(idx)}
                    className="rounded-xl border px-2 py-2.5 text-center text-xs font-bold transition"
                    style={
                      idx === step
                        ? {
                            borderColor: 'var(--color-primary)',
                            backgroundColor: 'rgba(38, 117, 245, 0.14)',
                            color: 'var(--color-primary)',
                          }
                        : {
                            borderColor: 'var(--border-card)',
                            backgroundColor: 'var(--bg-surface)',
                            color: 'var(--text-muted)',
                          }
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="tech-card rounded-3xl p-6 space-y-5">
                {step === 0 && (
                  <div className="space-y-5">
                    {/* Prominent Photo Upload Box */}
                    <div
                      className="flex flex-col items-center gap-4 rounded-2xl border p-5 sm:flex-row"
                      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
                    >
                      <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#35D3F2]/60 bg-[#101C35] font-display text-2xl font-extrabold text-white">
                        {photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={photo} alt="Player preview" className="h-full w-full object-cover" />
                        ) : (
                          getInitials(fullName || 'TP')
                        )}
                      </div>

                      <div className="flex-1 text-center sm:text-left space-y-2">
                        <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--color-primary)' }}>
                          Player Profile Photograph
                        </div>
                        <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          Upload from phone or computer. Supports JPG, JPEG, PNG, WEBP up to 5 MB.
                        </p>

                        <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                          <label
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition hover:opacity-90"
                            style={{ backgroundColor: 'var(--color-primary)' }}
                          >
                            {photo ? <Camera className="h-3.5 w-3.5" /> : <Upload className="h-3.5 w-3.5" />}
                            {photo ? 'Change Photo' : 'Upload Photo'}
                            <input
                              type="file"
                              accept="image/jpeg,image/jpg,image/png,image/webp"
                              onChange={handlePhoto}
                              className="hidden"
                            />
                          </label>

                          {photo && (
                            <button
                              type="button"
                              onClick={handleRemovePhoto}
                              className="inline-flex items-center gap-1 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-400 hover:bg-red-500/20"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Remove
                            </button>
                          )}
                        </div>

                        {photoProgress !== null && (
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-500/20">
                            <div
                              className="h-full transition-all"
                              style={{ width: `${photoProgress}%`, backgroundColor: 'var(--color-accent)' }}
                            />
                          </div>
                        )}
                        {photoSuccess && (
                          <p className="text-[11px] font-semibold" style={{ color: 'var(--color-accent)' }}>
                            {photoSuccess}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <input type="text" placeholder="Full Name *" value={fullName} onChange={(e) => setFullName(e.target.value)} style={inputStyle} className="rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none" />
                      <input type="tel" placeholder="Mobile Number *" value={mobile} onChange={(e) => setMobile(e.target.value)} style={inputStyle} className="rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none" />
                      <input type="number" placeholder="Age" value={age} onChange={(e) => setAge(e.target.value)} style={inputStyle} className="rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none" />
                      <input type="text" placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} style={inputStyle} className="rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none" />
                      <input type="email" placeholder="Email (Optional)" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} className="sm:col-span-2 rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none" />
                    </div>
                  </div>
                )}

                {step === 1 && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <select value={role} onChange={(e) => setRole(e.target.value as PortalPlayingRole)} style={inputStyle} className="rounded-xl border px-3 py-2.5 text-sm">
                      <option value="Batsman">Batsman</option>
                      <option value="Bowler">Bowler</option>
                      <option value="All-rounder">All-rounder</option>
                      <option value="Wicketkeeper">Wicketkeeper</option>
                    </select>
                    <select value={batStyle} onChange={(e) => setBatStyle(e.target.value as BattingStyle)} style={inputStyle} className="rounded-xl border px-3 py-2.5 text-sm">
                      <option value="Right-hand">Right-hand</option>
                      <option value="Left-hand">Left-hand</option>
                    </select>
                    <select value={bowlStyle} onChange={(e) => setBowlStyle(e.target.value as BowlingStyle)} style={inputStyle} className="rounded-xl border px-3 py-2.5 text-sm">
                      <option value="Right-arm fast">Right-arm fast</option>
                      <option value="Left-arm fast">Left-arm fast</option>
                      <option value="Right-arm medium">Right-arm medium</option>
                      <option value="Left-arm medium">Left-arm medium</option>
                      <option value="Right-arm spin">Right-arm spin</option>
                      <option value="Left-arm spin">Left-arm spin</option>
                      <option value="Not applicable">Not applicable</option>
                    </select>
                    <select value={position} onChange={(e) => setPosition(e.target.value as PreferredPosition)} style={inputStyle} className="rounded-xl border px-3 py-2.5 text-sm">
                      <option value="Opening">Opening</option>
                      <option value="Top order">Top order</option>
                      <option value="Middle order">Middle order</option>
                      <option value="Finisher">Finisher</option>
                    </select>
                    <select value={experience} onChange={(e) => setExperience(e.target.value as PlayingExperience)} style={inputStyle} className="rounded-xl border px-3 py-2.5 text-sm">
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={wk} onChange={(e) => setWk(e.target.checked)} className="h-4 w-4 accent-[#2675F5]" />
                      Wicketkeeping Ability
                    </label>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border p-4 space-y-2" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}>
                      <label className="block text-xs font-black uppercase tracking-wider" style={{ color: 'var(--color-primary)' }}>
                        MY AUCTION BASE PRICE (₹)
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-2.5 font-mono text-sm font-bold" style={{ color: 'var(--color-accent)' }}>
                          ₹
                        </span>
                        <input
                          type="number"
                          min={1}
                          step={1}
                          value={auctionBasePrice}
                          onChange={(e) => setAuctionBasePrice(e.target.value)}
                          placeholder="e.g. 100"
                          style={inputStyle}
                          className="w-full rounded-xl border py-2.5 pl-8 pr-3 font-mono text-sm font-bold focus:outline-none"
                        />
                      </div>
                      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        Set your starting price for turf auctions. This price will be used when you are selected for an auction.
                      </p>
                    </div>

                    <label className="flex items-center gap-2 text-xs font-semibold">
                      <input type="checkbox" checked={includeRatings} onChange={(e) => setIncludeRatings(e.target.checked)} className="h-4 w-4 accent-[#2675F5]" />
                      Include Self Ratings (1–10)
                    </label>
                    {includeRatings && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        {[
                          { label: 'Batting', v: batRate, set: setBatRate },
                          { label: 'Bowling', v: bowlRate, set: setBowlRate },
                          { label: 'Fielding', v: fieldRate, set: setFieldRate },
                          { label: 'Wicketkeeping', v: wkRate, set: setWkRate },
                        ].map((r) => (
                          <div key={r.label} className="rounded-xl border p-3" style={{ borderColor: 'var(--border-card)' }}>
                            <div className="flex justify-between text-xs font-bold">
                              <span>{r.label}</span>
                              <span className="font-mono" style={{ color: 'var(--color-primary)' }}>{r.v}/10</span>
                            </div>
                            <input type="range" min={1} max={10} value={r.v} onChange={(e) => r.set(Number(e.target.value))} className="mt-2 w-full accent-[#2675F5]" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {step === 3 && (
                  <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                    Review your live Player Identity Card on the right. Click{' '}
                    <strong>Complete Registration</strong> to generate your unique Player ID.
                  </p>
                )}

                {error && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-400">
                    <span>{error}</span>
                    {error.toLowerCase().includes('sign in') && (
                      <Link
                        href="/player-portal/login"
                        className="rounded-lg bg-[#2675F5] px-3 py-1 font-bold text-white hover:bg-[#3985FF]"
                      >
                        Go to Login →
                      </Link>
                    )}
                  </div>
                )}

                <div className="flex justify-between border-t pt-4" style={{ borderColor: 'var(--border-card)' }}>
                  <button
                    type="button"
                    disabled={step === 0}
                    onClick={() => setStep((s) => s - 1)}
                    className="inline-flex items-center gap-1 rounded-xl border px-4 py-2 text-xs font-bold disabled:opacity-40"
                    style={{ borderColor: 'var(--border-card)' }}
                  >
                    <ArrowLeft className="h-4 w-4" /> Back
                  </button>
                  {step < 3 ? (
                    <button
                      type="button"
                      onClick={nextStep}
                      className="inline-flex items-center gap-1 rounded-xl px-5 py-2 text-xs font-black uppercase text-white"
                      style={{ backgroundColor: 'var(--color-primary)' }}
                    >
                      Next <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSubmit}
                      className="inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-xs font-black uppercase text-white"
                      style={{ backgroundColor: 'var(--color-primary)' }}
                    >
                      <UserPlus className="h-4 w-4" /> Complete Registration
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="mb-2 text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--color-primary)' }}>
                Live Card Preview
              </div>
              <PlayerIdentityCard profile={previewProfile} showShareButton={false} compact />
            </div>
          </div>
        )}
      </main>

      <MobileBottomNav />
    </div>
  );
}
