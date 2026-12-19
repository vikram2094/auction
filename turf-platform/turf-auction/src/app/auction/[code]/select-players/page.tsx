'use client';

import React, { Suspense, use, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  IndianRupee,
  RefreshCw,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { getInitials } from '@/components/PlayerProfile';
import { useAuctionStore } from '@/lib/store';
import { computeOverall } from '@/lib/demo-data';
import type { PlayingStyle, PublicPlayerProfile } from '@/types/auction';

const emptySubscribe = () => () => {};

function getOverallFromProfile(p: PublicPlayerProfile): number | null {
  if (p.batting_rating == null && p.bowling_rating == null && p.fielding_rating == null) {
    return null;
  }
  const style: PlayingStyle = p.playing_role === 'All-rounder' ? 'All-Rounder' : p.playing_role;
  return computeOverall(
    (p.batting_rating ?? 7) * 10,
    (p.bowling_rating ?? 7) * 10,
    (p.fielding_rating ?? 7) * 10,
    (p.wicketkeeping_rating ?? (p.wicketkeeping ? 8 : 3)) * 10,
    style
  );
}

function getPlayerBasePrice(p: PublicPlayerProfile): number | null {
  const val = p.auction_base_price;
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
    return Math.round(val);
  }
  return null;
}

function SelectPlayersContent({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectParam = searchParams.get('preselect') ?? '';
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const {
    getAuctionByCode,
    hydrated,
    searchPublicPlayerProfiles,
    refreshPlayerProfilesFromPortal,
    setAuctionPlayersWithBasePrices,
  } = useAuctionStore();

  const bundle = getAuctionByCode(code);

  const [step, setStep] = useState<'select' | 'review'>('select');
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [initialized, setInitialized] = useState(false);

  // Fetch latest registered players & base prices from Player Portal
  useEffect(() => {
    refreshPlayerProfilesFromPortal();
    const id = setInterval(() => {
      refreshPlayerProfilesFromPortal();
    }, 3000);
    return () => clearInterval(id);
  }, [refreshPlayerProfilesFromPortal]);

  // Pre-populate selection from existing auction pool or ?preselect= query param
  useEffect(() => {
    if (!bundle || initialized) return;
    const existingIds: string[] = [];
    for (const pl of bundle.players) {
      if (pl.player_profile_id && !existingIds.includes(pl.player_profile_id)) {
        existingIds.push(pl.player_profile_id);
      }
    }
    const preselected = preselectParam
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const id of preselected) {
      if (!existingIds.includes(id)) existingIds.push(id);
    }
    if (existingIds.length > 0) {
      setSelectedIds(existingIds);
      if (preselected.length > 0) {
        setStep('review');
      }
    }
    setInitialized(true);
  }, [bundle, initialized, preselectParam]);

  const allProfiles = searchPublicPlayerProfiles('');
  const filteredProfiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allProfiles;
    return allProfiles.filter(
      (p) =>
        p.full_name.toLowerCase().includes(q) ||
        p.player_id.toLowerCase().includes(q) ||
        p.playing_role.toLowerCase().includes(q)
    );
  }, [allProfiles, query]);

  const selectedProfiles = useMemo(() => {
    const map = new Map(allProfiles.map((p) => [p.id, p]));
    return selectedIds.map((id) => map.get(id)).filter(Boolean) as PublicPlayerProfile[];
  }, [allProfiles, selectedIds]);

  if (!mounted || !hydrated) {
    return <div className="p-8" style={{ color: 'var(--text-muted)' }}>Loading registered players...</div>;
  }

  if (!bundle) {
    return (
      <div className="mx-auto max-w-lg p-8 text-center">
        <h1 className="font-display text-3xl font-bold">ROOM NOT FOUND</h1>
        <Link href="/create" className="mt-4 inline-block underline" style={{ color: 'var(--color-primary)' }}>
          Create New Auction
        </Link>
      </div>
    );
  }

  const toggleSelect = (profileId: string) => {
    setError(null);
    setSelectedIds((prev) =>
      prev.includes(profileId) ? prev.filter((x) => x !== profileId) : [...prev, profileId]
    );
  };

  const removeSelected = (profileId: string) => {
    setSelectedIds((prev) => prev.filter((x) => x !== profileId));
  };

  const handleGoToReview = () => {
    setError(null);
    if (selectedIds.length === 0) {
      setError('Select at least 1 player from Player Portal to continue.');
      return;
    }
    setStep('review');
  };

  const missingPricePlayers = selectedProfiles.filter((p) => getPlayerBasePrice(p) === null);
  const validCount = selectedProfiles.length - missingPricePlayers.length;

  const handleSaveAndContinue = async () => {
    setError(null);
    if (missingPricePlayers.length > 0) {
      setError(
        `${missingPricePlayers.map((p) => p.full_name).join(', ')} ha${missingPricePlayers.length > 1 ? 've' : 's'} not set a base price in Player Portal. Remove them or ask them to set their price first.`
      );
      return;
    }

    const items = selectedProfiles.map((p) => ({
      profileId: p.id,
      basePrice: getPlayerBasePrice(p)!,
    }));

    setSaving(true);
    const res = await setAuctionPlayersWithBasePrices(bundle.auction.room_code, items);
    setSaving(false);
    if (!res.ok) {
      setError(res.error || 'Could not save selected players.');
      return;
    }
    router.push(`/auction/${bundle.auction.room_code}/captains`);
  };

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 space-y-6">
      {/* Header */}
      <div className="broadcast-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--color-accent)' }}>
            <span>{bundle.auction.match_name}</span>
            <span>•</span>
            <span className="font-mono" style={{ color: 'var(--color-primary)' }}>
              ROOM #{bundle.auction.room_code}
            </span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-wide sm:text-4xl">
            {step === 'select' ? 'SELECT AUCTION PLAYERS' : 'REVIEW PLAYERS & BASE PRICES'}
          </h1>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            {step === 'select'
              ? 'Choose registered players from Player Portal to enter this auction pool.'
              : 'Read-only base prices fetched directly from Player Portal. Snapshots are locked for this auction.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="rounded-xl border px-3.5 py-2 font-mono text-xs font-bold"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'rgba(38, 117, 245, 0.12)',
              color: 'var(--color-primary)',
            }}
          >
            {selectedIds.length} SELECTED
          </div>
          <button
            type="button"
            onClick={() => refreshPlayerProfilesFromPortal()}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold"
            style={{ borderColor: 'var(--border-card)', color: 'var(--text-muted)' }}
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* Stepper Indicator */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setStep('select')}
          className="flex items-center justify-center gap-2 rounded-xl border py-3 text-xs font-black uppercase tracking-wider transition"
          style={{
            borderColor: step === 'select' ? 'var(--color-primary)' : 'var(--border-card)',
            backgroundColor: step === 'select' ? 'rgba(38, 117, 245, 0.14)' : 'var(--bg-surface)',
            color: step === 'select' ? 'var(--color-primary)' : 'var(--text-muted)',
          }}
        >
          <Users className="h-4 w-4" /> 1. Select Players ({selectedIds.length})
        </button>
        <button
          type="button"
          onClick={handleGoToReview}
          className="flex items-center justify-center gap-2 rounded-xl border py-3 text-xs font-black uppercase tracking-wider transition"
          style={{
            borderColor: step === 'review' ? 'var(--color-primary)' : 'var(--border-card)',
            backgroundColor: step === 'review' ? 'rgba(38, 117, 245, 0.14)' : 'var(--bg-surface)',
            color: step === 'review' ? 'var(--color-primary)' : 'var(--text-muted)',
          }}
        >
          <IndianRupee className="h-4 w-4" /> 2. Review Base Prices ({validCount}/{selectedIds.length})
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-400">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {step === 'select' ? (
        <div className="space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-4 top-3.5 h-4 w-4" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Player Portal by name, Player ID, or role..."
              className="w-full rounded-xl border py-3 pl-11 pr-4 text-sm focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-card)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {/* Registered Players List */}
          {filteredProfiles.length === 0 ? (
            <div
              className="rounded-2xl border border-dashed p-12 text-center"
              style={{ borderColor: 'var(--border-card)', color: 'var(--text-muted)' }}
            >
              <Users className="mx-auto h-10 w-10 opacity-50" />
              <h3 className="mt-3 font-display text-2xl font-bold uppercase" style={{ color: 'var(--text-primary)' }}>
                {query ? 'No Matching Players' : 'No Registered Players Yet'}
              </h3>
              <p className="mt-1 text-xs">
                {query
                  ? `No Player Portal profile matches "${query}".`
                  : 'Register players in Player Portal first, then click Refresh above.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProfiles.map((p) => {
                const isSelected = selectedIds.includes(p.id);
                const overall = getOverallFromProfile(p);
                const bp = getPlayerBasePrice(p);
                return (
                  <div
                    key={p.id}
                    onClick={() => toggleSelect(p.id)}
                    className="flex cursor-pointer items-center gap-3.5 rounded-2xl border p-4 transition"
                    style={{
                      borderColor: isSelected ? 'var(--color-primary)' : 'var(--border-card)',
                      backgroundColor: isSelected ? 'rgba(38, 117, 245, 0.12)' : 'var(--bg-surface)',
                    }}
                  >
                    <div
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border"
                      style={{
                        borderColor: isSelected ? 'var(--color-primary)' : 'var(--border-card)',
                        backgroundColor: isSelected ? 'var(--color-primary)' : 'transparent',
                        color: isSelected ? '#FFFFFF' : 'transparent',
                      }}
                    >
                      <Check className="h-4 w-4" />
                    </div>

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

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-white"
                          style={{ backgroundColor: 'var(--color-primary)' }}
                        >
                          {p.player_id}
                        </span>
                        {overall != null && (
                          <span className="font-mono text-[10px] font-bold" style={{ color: 'var(--color-accent)' }}>
                            OVR {overall}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 truncate font-semibold text-sm">{p.full_name}</div>
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="truncate" style={{ color: 'var(--text-muted)' }}>
                          {p.playing_role}
                        </span>
                        <span
                          className="shrink-0 font-mono font-bold"
                          style={{ color: bp != null ? 'var(--color-accent)' : '#F87171' }}
                        >
                          {bp != null ? `₹${bp}` : 'No Price'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Selected Players Summary Chips */}
          {selectedProfiles.length > 0 && (
            <div className="broadcast-card rounded-2xl p-4">
              <div className="mb-2.5 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Selected Players ({selectedProfiles.length})
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedProfiles.map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'rgba(38, 117, 245, 0.12)',
                    }}
                  >
                    <span>{p.full_name}</span>
                    <button
                      type="button"
                      onClick={() => removeSelected(p.id)}
                      className="rounded-full p-0.5 text-red-400 hover:bg-red-500/20"
                      title={`Remove ${p.full_name}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Footer Action */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={handleGoToReview}
              className="inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-black uppercase tracking-wider text-white shadow-xl transition hover:opacity-90 disabled:opacity-40"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              Review Base Prices ({selectedIds.length})
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {missingPricePlayers.length > 0 && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <div>
                <strong>{missingPricePlayers.length} player(s) have not set an auction base price.</strong>{' '}
                Base prices are managed exclusively by players inside <strong>Turf Player Portal</strong>.
                Ask them to update <em>My Auction Base Price (₹)</em> in their profile and click{' '}
                <strong>Refresh</strong>, or remove them from this auction pool to continue.
              </div>
            </div>
          )}

          {/* Read-Only Player Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {selectedProfiles.map((p) => {
              const overall = getOverallFromProfile(p);
              const bp = getPlayerBasePrice(p);
              const hasPrice = bp !== null;
              return (
                <div
                  key={p.id}
                  className="broadcast-card flex flex-col gap-4 rounded-2xl p-4"
                  style={{
                    borderColor: hasPrice ? 'var(--border-subtle)' : 'rgba(248, 113, 113, 0.5)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl font-display text-lg font-extrabold text-white"
                        style={{ background: 'linear-gradient(135deg, #2675F5 0%, #101C35 100%)' }}
                      >
                        {p.profile_photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.profile_photo} alt={p.full_name} className="h-full w-full object-cover" />
                        ) : (
                          getInitials(p.full_name)
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-white"
                            style={{ backgroundColor: 'var(--color-primary)' }}
                          >
                            {p.player_id}
                          </span>
                          {overall != null && (
                            <span className="font-mono text-[10px] font-bold" style={{ color: 'var(--color-accent)' }}>
                              OVR {overall}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 truncate font-display text-xl font-extrabold uppercase">
                          {p.full_name}
                        </div>
                        <div className="truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {p.playing_role}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeSelected(p.id)}
                      title="Remove from auction"
                      className="rounded-lg p-1.5 text-red-400 hover:bg-red-500/15"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* READ-ONLY PLAYER-SET BASE PRICE */}
                  <div
                    className="flex items-center justify-between rounded-xl border px-3.5 py-3"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: hasPrice ? 'var(--border-subtle)' : 'rgba(248, 113, 113, 0.45)',
                    }}
                  >
                    <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                      Player-Set Base Price
                    </span>
                    {hasPrice ? (
                      <span className="font-mono text-lg font-black" style={{ color: 'var(--color-accent)' }}>
                        ₹{bp}
                      </span>
                    ) : (
                      <span className="rounded-md bg-red-500/15 px-2 py-0.5 text-[10px] font-black uppercase text-red-400">
                        BASE PRICE NOT SET
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep('select')}
              className="inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold uppercase"
              style={{ borderColor: 'var(--border-card)' }}
            >
              <ArrowLeft className="h-4 w-4" /> Back to Select Players
            </button>

            <button
              type="button"
              disabled={saving || selectedProfiles.length === 0 || missingPricePlayers.length > 0}
              onClick={handleSaveAndContinue}
              className="inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-black uppercase tracking-wider text-white shadow-xl transition hover:opacity-90 disabled:opacity-40"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              {saving ? 'Locking Snapshot...' : 'Confirm Players & Continue to QR'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

export default function SelectPlayersPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <Suspense fallback={<div className="p-8">Loading Player Selection...</div>}>
        <SelectPlayersContent params={params} />
      </Suspense>
    </div>
  );
}
