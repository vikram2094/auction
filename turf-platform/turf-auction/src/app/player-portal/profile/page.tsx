'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Camera, CheckCircle2, Save, Trash2 } from 'lucide-react';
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

export default function PortalProfilePage() {
  const { myProfile, updateProfile, hydrated } = usePortalStore();
  const [fullName, setFullName] = useState(myProfile?.full_name ?? '');
  const [city, setCity] = useState(myProfile?.city ?? '');
  const [mobile, setMobile] = useState(myProfile?.mobile ?? '');
  const [role, setRole] = useState<PortalPlayingRole>(myProfile?.playing_role ?? 'All-rounder');
  const [batStyle, setBatStyle] = useState<BattingStyle>(myProfile?.batting_style ?? 'Right-hand');
  const [bowlStyle, setBowlStyle] = useState<BowlingStyle>(myProfile?.bowling_style ?? 'Right-arm medium');
  const [position, setPosition] = useState<PreferredPosition>(myProfile?.preferred_position ?? 'Middle order');
  const [experience, setExperience] = useState<PlayingExperience>(myProfile?.experience ?? 'Intermediate');
  const [wk, setWk] = useState(myProfile?.wicketkeeping ?? false);
  const [bat, setBat] = useState(myProfile?.batting_rating ?? 7);
  const [bowl, setBowl] = useState(myProfile?.bowling_rating ?? 7);
  const [field, setField] = useState(myProfile?.fielding_rating ?? 7);
  const [wkRate, setWkRate] = useState(myProfile?.wicketkeeping_rating ?? 4);
  const [auctionBasePrice, setAuctionBasePrice] = useState(
    myProfile?.auction_base_price != null ? String(myProfile.auction_base_price) : ''
  );
  const [priceError, setPriceError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [photoProgress, setPhotoProgress] = useState<number | null>(null);
  const [photoMsg, setPhotoMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !myProfile) return;
    setPhotoMsg(null);
    setPhotoProgress(10);

    const res = await uploadPlayerPhoto(file, (pct) => setPhotoProgress(pct));
    setPhotoProgress(null);

    if (!res.ok || !res.url) {
      setPhotoMsg({ type: 'err', text: res.error || 'Photo upload failed.' });
      return;
    }

    if (myProfile.profile_photo) {
      await deletePlayerPhotoFromStorage(myProfile.profile_photo);
    }
    const upd = await updateProfile(myProfile.id, { profile_photo: res.url });
    if (!upd.ok) {
      setPhotoMsg({ type: 'err', text: upd.error || 'Could not save photo.' });
      return;
    }
    setPhotoMsg({ type: 'ok', text: 'Profile photo updated!' });
  };

  const handleRemovePhoto = async () => {
    if (!myProfile) return;
    setPhotoMsg(null);
    if (myProfile.profile_photo) {
      await deletePlayerPhotoFromStorage(myProfile.profile_photo);
    }
    await updateProfile(myProfile.id, { profile_photo: null });
    setPhotoMsg({ type: 'ok', text: 'Profile photo removed.' });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myProfile) return;
    setSaved(false);
    setPriceError(null);
    const trimmedBp = auctionBasePrice.trim();
    const parsedBp = trimmedBp ? Number(trimmedBp) : null;
    if (parsedBp !== null && (!Number.isFinite(parsedBp) || parsedBp <= 0)) {
      setPriceError('Auction base price must be a positive number greater than ₹0.');
      return;
    }
    const res = await updateProfile(myProfile.id, {
      full_name: fullName || myProfile.full_name,
      city: city || myProfile.city,
      mobile: mobile || myProfile.mobile,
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
      auction_base_price: parsedBp,
    });
    if (res.ok) setSaved(true);
    else setPriceError(res.error || 'Could not update profile.');
  };

  const inputStyle = {
    backgroundColor: 'var(--bg-elevated)',
    borderColor: 'var(--border-card)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="min-h-screen flex flex-col">
      <PortalNavbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 space-y-6">
        <h1 className="font-display text-4xl font-extrabold uppercase">MY CRICKET PROFILE</h1>

        {!hydrated ? (
          <div className="h-64 animate-pulse rounded-3xl bg-white/10" />
        ) : !myProfile ? (
          <div className="tech-card rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No player profile registered yet.</p>
            <Link href="/player-portal/register" className="inline-block rounded-xl px-5 py-2.5 text-xs font-black uppercase text-white" style={{ backgroundColor: 'var(--color-primary)' }}>
              Register Now
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <PlayerIdentityCard profile={myProfile} />
            </div>

            <form onSubmit={handleSave} className="tech-card rounded-3xl p-6 space-y-4 lg:col-span-6">
              <h2 className="font-display text-2xl font-bold uppercase">Edit Identity &amp; Skills</h2>

              {/* Photo Management Section */}
              <div
                className="flex flex-col items-center gap-4 rounded-2xl border p-4 sm:flex-row"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
              >
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#35D3F2]/60 bg-[#101C35] font-display text-2xl font-extrabold text-white">
                  {myProfile.profile_photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={myProfile.profile_photo} alt={myProfile.full_name} className="h-full w-full object-cover" />
                  ) : (
                    getInitials(myProfile.full_name)
                  )}
                </div>

                <div className="flex-1 text-center sm:text-left space-y-2">
                  <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                    <label
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white transition hover:opacity-90"
                      style={{ backgroundColor: 'var(--color-primary)' }}
                    >
                      <Camera className="h-3.5 w-3.5" /> Edit Photo
                      <input
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp"
                        onChange={handlePhotoChange}
                        className="hidden"
                      />
                    </label>
                    {myProfile.profile_photo && (
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        className="inline-flex items-center gap-1 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-400 hover:bg-red-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove Photo
                      </button>
                    )}
                  </div>
                  {photoProgress !== null && (
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-500/20">
                      <div className="h-full transition-all" style={{ width: `${photoProgress}%`, backgroundColor: 'var(--color-accent)' }} />
                    </div>
                  )}
                  {photoMsg && (
                    <p
                      className="text-xs font-semibold"
                      style={{ color: photoMsg.type === 'ok' ? 'var(--color-accent)' : '#F87171' }}
                    >
                      {photoMsg.text}
                    </p>
                  )}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input type="text" value={fullName || myProfile.full_name} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name" style={inputStyle} className="rounded-xl border px-3 py-2 text-sm" />
                <input type="text" value={mobile || myProfile.mobile} onChange={(e) => setMobile(e.target.value)} placeholder="Mobile" style={inputStyle} className="rounded-xl border px-3 py-2 text-sm" />
                <input type="text" value={city || myProfile.city} onChange={(e) => setCity(e.target.value)} placeholder="City" style={inputStyle} className="rounded-xl border px-3 py-2 text-sm" />
                <select value={role} onChange={(e) => setRole(e.target.value as PortalPlayingRole)} style={inputStyle} className="rounded-xl border px-3 py-2 text-sm">
                  <option value="Batsman">Batsman</option>
                  <option value="Bowler">Bowler</option>
                  <option value="All-rounder">All-rounder</option>
                  <option value="Wicketkeeper">Wicketkeeper</option>
                </select>
                <select value={batStyle} onChange={(e) => setBatStyle(e.target.value as BattingStyle)} style={inputStyle} className="rounded-xl border px-3 py-2 text-sm">
                  <option value="Right-hand">Right-hand</option>
                  <option value="Left-hand">Left-hand</option>
                </select>
                <select value={bowlStyle} onChange={(e) => setBowlStyle(e.target.value as BowlingStyle)} style={inputStyle} className="rounded-xl border px-3 py-2 text-sm">
                  <option value="Right-arm fast">Right-arm fast</option>
                  <option value="Left-arm fast">Left-arm fast</option>
                  <option value="Right-arm medium">Right-arm medium</option>
                  <option value="Left-arm medium">Left-arm medium</option>
                  <option value="Right-arm spin">Right-arm spin</option>
                  <option value="Left-arm spin">Left-arm spin</option>
                  <option value="Not applicable">Not applicable</option>
                </select>
                <select value={position} onChange={(e) => setPosition(e.target.value as PreferredPosition)} style={inputStyle} className="rounded-xl border px-3 py-2 text-sm">
                  <option value="Opening">Opening</option>
                  <option value="Top order">Top order</option>
                  <option value="Middle order">Middle order</option>
                  <option value="Finisher">Finisher</option>
                </select>
                <select value={experience} onChange={(e) => setExperience(e.target.value as PlayingExperience)} style={inputStyle} className="rounded-xl border px-3 py-2 text-sm">
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: 'Bat', v: bat, set: setBat },
                  { label: 'Bowl', v: bowl, set: setBowl },
                  { label: 'Field', v: field, set: setField },
                  { label: 'WK', v: wkRate, set: setWkRate },
                ].map((s) => (
                  <div key={s.label}>
                    <div className="text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>{s.label} ({s.v}/10)</div>
                    <input type="range" min={1} max={10} value={s.v} onChange={(e) => s.set(Number(e.target.value))} className="w-full accent-[#2675F5]" />
                  </div>
                ))}
              </div>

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
                    onChange={(e) => {
                      setPriceError(null);
                      setAuctionBasePrice(e.target.value);
                    }}
                    placeholder={
                      myProfile.auction_base_price != null
                        ? String(myProfile.auction_base_price)
                        : 'e.g. 100'
                    }
                    style={inputStyle}
                    className="w-full rounded-xl border py-2.5 pl-8 pr-3 font-mono text-sm font-bold focus:outline-none"
                  />
                </div>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Set your starting price for turf auctions. This price will be used when you are selected for an auction.
                </p>
                {priceError && <p className="text-xs font-semibold text-red-400">{priceError}</p>}
              </div>

              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={wk} onChange={(e) => setWk(e.target.checked)} className="h-4 w-4 accent-[#2675F5]" />
                Wicketkeeping Ability
              </label>

              {saved && (
                <div className="flex items-center gap-2 rounded-xl bg-[#2675F5]/15 px-3 py-2 text-xs" style={{ color: 'var(--color-primary)' }}>
                  <CheckCircle2 className="h-4 w-4" /> Profile updated!
                </div>
              )}

              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-black uppercase text-white"
                style={{ backgroundColor: 'var(--color-primary)' }}
              >
                <Save className="h-4 w-4" /> Save Changes
              </button>
            </form>
          </div>
        )}
      </main>
      <MobileBottomNav />
    </div>
  );
}
