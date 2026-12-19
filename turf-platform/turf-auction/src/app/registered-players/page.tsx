'use client';

import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  Award,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Gavel,
  MapPin,
  Radio,
  Search,
  Shield,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { getInitials } from '@/components/PlayerProfile';
import { useAuctionStore } from '@/lib/store';
import { computeOverall } from '@/lib/demo-data';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { computePlayerPerformance } from '../../../../shared/shared-utilities';
import type { PlayerMatchStatistic } from '../../../../shared/database-types';
import type { PlayingStyle, PublicPlayerProfile } from '@/types/auction';

const emptySubscribe = () => () => {};
const PAGE_SIZE = 12;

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

export default function RegisteredPlayersDashboardPage() {
  const router = useRouter();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const {
    auctions,
    hydrated,
    isDemoMode,
    searchPublicPlayerProfiles,
    refreshPlayerProfilesFromPortal,
    removeRegisteredPlayerProfile,
  } = useAuctionStore();

  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [experienceFilter, setExperienceFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'available' | 'in_auction'>('all');
  const [page, setPage] = useState(1);

  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [targetRoomCode, setTargetRoomCode] = useState('');
  const [viewingPlayer, setViewingPlayer] = useState<PublicPlayerProfile | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<PublicPlayerProfile | null>(null);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [matchStats, setMatchStats] = useState<PlayerMatchStatistic[]>([]);

  // Realtime updates: Supabase postgres_changes when configured, live polling in Local Mode
  useEffect(() => {
    refreshPlayerProfilesFromPortal();

    const loadStats = () => {
      try {
        const raw = localStorage.getItem('turf_platform_match_stats_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setMatchStats(parsed);
        }
      } catch {
        // ignore
      }
    };
    loadStats();

    const pollId = setInterval(() => {
      refreshPlayerProfilesFromPortal();
      loadStats();
    }, 3000);

    if (isDemoMode) {
      return () => clearInterval(pollId);
    }

    const sb = getSupabaseBrowserClient();
    if (!sb) return () => clearInterval(pollId);
    const channel = sb
      .channel('registered-players-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'player_profiles' },
        () => {
          refreshPlayerProfilesFromPortal();
        }
      )
      .subscribe();

    return () => {
      clearInterval(pollId);
      sb.removeChannel(channel);
    };
  }, [isDemoMode, refreshPlayerProfilesFromPortal]);

  // Real public profiles (never exposes mobile/email)
  const publicProfiles = searchPublicPlayerProfiles('');

  // Identify players currently in active auctions (lobby, live, paused)
  const activeAuctionRooms = useMemo(
    () =>
      Object.values(auctions).filter(
        (b) => b.auction.status === 'lobby' || b.auction.status === 'live' || b.auction.status === 'paused'
      ),
    [auctions]
  );

  const inAuctionProfileIds = useMemo(() => {
    const ids = new Set<string>();
    for (const room of activeAuctionRooms) {
      for (const pl of room.players) {
        if (pl.player_profile_id) ids.add(pl.player_profile_id);
      }
    }
    return ids;
  }, [activeAuctionRooms]);

  const effectiveTargetRoom = targetRoomCode || activeAuctionRooms[0]?.auction.room_code || '';

  // Stats
  const totalCount = publicProfiles.length;
  const activeCount = publicProfiles.length;
  const inAuctionCount = publicProfiles.filter((p) => inAuctionProfileIds.has(p.id)).length;
  const availableCount = Math.max(0, totalCount - inAuctionCount);

  // Filtering
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publicProfiles.filter((p) => {
      if (q) {
        const hit =
          p.full_name.toLowerCase().includes(q) ||
          p.player_id.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (roleFilter !== 'All' && p.playing_role !== roleFilter) return false;
      if (experienceFilter !== 'All' && p.experience !== experienceFilter) return false;
      const isInAuction = inAuctionProfileIds.has(p.id);
      if (statusFilter === 'available' && isInAuction) return false;
      if (statusFilter === 'in_auction' && !isInAuction) return false;
      return true;
    });
  }, [publicProfiles, query, roleFilter, experienceFilter, statusFilter, inAuctionProfileIds]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleProceedToAuction = () => {
    if (selectedIds.length === 0) return;
    if (!effectiveTargetRoom) {
      router.push('/create');
      return;
    }
    router.push(
      `/auction/${effectiveTargetRoom}/select-players?preselect=${encodeURIComponent(selectedIds.join(','))}`
    );
  };

  const handleConfirmRemove = async () => {
    if (!confirmRemove || removing) return;
    setRemoving(true);
    setRemoveError(null);
    const res = await removeRegisteredPlayerProfile(confirmRemove.id);
    setRemoving(false);
    if (!res.ok) {
      setRemoveError(res.error || 'Could not remove player.');
      return;
    }
    setSelectedIds((prev) => prev.filter((id) => id !== confirmRemove.id));
    if (viewingPlayer?.id === confirmRemove.id) setViewingPlayer(null);
    setConfirmRemove(null);
  };

  const viewingPerf = viewingPlayer ? computePlayerPerformance(viewingPlayer.id, matchStats) : null;
  const viewingHistory = viewingPlayer
    ? matchStats.filter((m) => m.player_profile_id === viewingPlayer.id)
    : [];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--color-accent)' }}>
              <Radio className="h-3.5 w-3.5 animate-pulse" />
              Live From Turf Player Portal
            </div>
            <h1 className="mt-1 font-display text-4xl font-extrabold uppercase tracking-wide sm:text-5xl">
              REGISTERED PLAYERS
            </h1>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
              Browse verified player profiles registered in Player Portal. Select players to assign base prices for your auction.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {selectionMode ? (
              <>
                {activeAuctionRooms.length > 0 && (
                  <select
                    value={effectiveTargetRoom}
                    onChange={(e) => setTargetRoomCode(e.target.value)}
                    className="rounded-xl border px-3 py-2.5 text-xs font-bold focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-card)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {activeAuctionRooms.map((r) => (
                      <option key={r.auction.id} value={r.auction.room_code}>
                        Room #{r.auction.room_code} — {r.auction.match_name}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={handleProceedToAuction}
                  className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-lg transition hover:opacity-90 disabled:opacity-40"
                  style={{ backgroundColor: 'var(--color-primary)' }}
                >
                  <Gavel className="h-4 w-4" />
                  {effectiveTargetRoom
                    ? `Continue (${selectedIds.length})`
                    : `Create Room (${selectedIds.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectionMode(false);
                    setSelectedIds([]);
                  }}
                  className="rounded-xl border px-3.5 py-2.5 text-xs font-bold uppercase"
                  style={{ borderColor: 'var(--border-card)', color: 'var(--text-muted)' }}
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/player-portal/register"
                  className="broadcast-card inline-flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-black uppercase tracking-wider transition hover:opacity-85"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--color-accent)' }}
                >
                  + Register Player
                </Link>
                <button
                  type="button"
                  disabled={publicProfiles.length === 0}
                  onClick={() => setSelectionMode(true)}
                  className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-black uppercase tracking-wider text-white shadow-lg transition hover:opacity-90 disabled:opacity-40"
                  style={{ backgroundColor: 'var(--color-primary)' }}
                >
                  <Gavel className="h-4 w-4" />
                  Select Players for Auction
                </button>
              </>
            )}
          </div>
        </div>

        {/* Stat Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Total Registered', value: totalCount, icon: Users, accent: 'var(--color-primary)' },
            { label: 'Active Players', value: activeCount, icon: UserCheck, accent: 'var(--color-accent)' },
            { label: 'Available Players', value: availableCount, icon: Activity, accent: '#38BDF8' },
            { label: 'In Active Auctions', value: inAuctionCount, icon: Gavel, accent: '#60A5FA' },
          ].map((stat) => (
            <div key={stat.label} className="broadcast-card flex items-center justify-between rounded-2xl p-5">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  {stat.label}
                </div>
                <div className="mt-1 font-mono text-3xl font-black" style={{ color: stat.accent }}>
                  {!mounted || !hydrated ? '—' : stat.value}
                </div>
              </div>
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl"
                style={{ backgroundColor: 'rgba(38, 117, 245, 0.14)', color: stat.accent }}
              >
                <stat.icon className="h-5 w-5" />
              </div>
            </div>
          ))}
        </div>

        {/* Search & Filters */}
        <div className="broadcast-card grid gap-3 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3.5 top-3 h-4 w-4" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by player name or Player ID..."
              className="w-full rounded-xl border py-2.5 pl-10 pr-3 text-sm focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-card)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border px-3 py-2.5 text-sm focus:outline-none"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-card)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="All">All Roles</option>
            <option value="Batsman">Batsman</option>
            <option value="Bowler">Bowler</option>
            <option value="All-rounder">All-rounder</option>
            <option value="Wicketkeeper">Wicketkeeper</option>
          </select>

          <select
            value={experienceFilter}
            onChange={(e) => {
              setExperienceFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border px-3 py-2.5 text-sm focus:outline-none"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-card)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="All">All Experience</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as typeof statusFilter);
              setPage(1);
            }}
            className="rounded-xl border px-3 py-2.5 text-sm focus:outline-none"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-card)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="available">Available</option>
            <option value="in_auction">In Auction</option>
          </select>
        </div>

        {/* Player Cards Grid */}
        {!mounted || !hydrated ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-44 animate-pulse rounded-2xl bg-white/5" />
            ))}
          </div>
        ) : pageItems.length === 0 ? (
          <div
            className="rounded-2xl border border-dashed p-14 text-center"
            style={{ borderColor: 'var(--border-card)', color: 'var(--text-muted)' }}
          >
            <Users className="mx-auto h-10 w-10 opacity-50" />
            <h3 className="mt-3 font-display text-2xl font-bold uppercase" style={{ color: 'var(--text-primary)' }}>
              {publicProfiles.length === 0 ? 'No Registered Players Yet' : 'No Players Match Filters'}
            </h3>
            <p className="mt-1 text-xs">
              {publicProfiles.length === 0
                ? 'Players registered in Turf Player Portal will appear here automatically in real time.'
                : 'Try adjusting your search or filter selections.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pageItems.map((p) => {
              const overall = getOverallFromProfile(p);
              const isInAuction = inAuctionProfileIds.has(p.id);
              const isSelected = selectedIds.includes(p.id);
              const regDate = p.created_at
                ? new Date(p.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                : '—';

              return (
                <div
                  key={p.id}
                  onClick={() => (selectionMode ? toggleSelect(p.id) : setViewingPlayer(p))}
                  className="broadcast-card group relative cursor-pointer rounded-2xl p-5 transition hover:-translate-y-0.5"
                  style={{
                    borderColor: isSelected ? 'var(--color-primary)' : 'var(--border-card)',
                    backgroundColor: isSelected ? 'rgba(38, 117, 245, 0.12)' : undefined,
                  }}
                >
                  {selectionMode ? (
                    <div
                      className="absolute right-4 top-4 flex h-6 w-6 items-center justify-center rounded-md border"
                      style={{
                        borderColor: isSelected ? 'var(--color-primary)' : 'var(--border-card)',
                        backgroundColor: isSelected ? 'var(--color-primary)' : 'transparent',
                        color: isSelected ? '#FFFFFF' : 'transparent',
                      }}
                    >
                      <Check className="h-4 w-4" />
                    </div>
                  ) : (
                    <button
                      type="button"
                      title={`Remove ${p.full_name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setRemoveError(null);
                        setConfirmRemove(p);
                      }}
                      className="absolute right-3.5 top-3.5 rounded-lg p-1.5 text-red-400/80 transition hover:bg-red-500/15 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}

                  <div className="flex items-center gap-4">
                    <div
                      className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 font-display text-xl font-extrabold text-white"
                      style={{
                        borderColor: isInAuction ? 'var(--color-accent)' : 'var(--color-primary)',
                        background: 'linear-gradient(135deg, #2675F5 0%, #101C35 100%)',
                      }}
                    >
                      {p.profile_photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.profile_photo} alt={p.full_name} className="h-full w-full object-cover" />
                      ) : (
                        getInitials(p.full_name)
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-white"
                          style={{ backgroundColor: 'var(--color-primary)' }}
                        >
                          {p.player_id}
                        </span>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                          style={{
                            backgroundColor: isInAuction ? 'rgba(81, 200, 245, 0.16)' : 'rgba(38, 117, 245, 0.14)',
                            color: isInAuction ? 'var(--color-accent)' : 'var(--color-primary)',
                          }}
                        >
                          {isInAuction ? 'In Auction' : 'Available'}
                        </span>
                      </div>
                      <h3 className="mt-1 truncate font-display text-2xl font-extrabold uppercase">
                        {p.full_name}
                      </h3>
                      <p className="truncate text-xs font-semibold" style={{ color: 'var(--color-accent)' }}>
                        {p.playing_role}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl p-3 text-[11px]" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                    <div className="truncate">
                      <span style={{ color: 'var(--text-muted)' }}>Bat:</span> <strong>{p.batting_style}</strong>
                    </div>
                    <div className="truncate">
                      <span style={{ color: 'var(--text-muted)' }}>Bowl:</span> <strong>{p.bowling_style}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Base Price:</span>{' '}
                      <strong
                        className="font-mono"
                        style={{ color: p.auction_base_price ? 'var(--color-accent)' : '#F87171' }}
                      >
                        {p.auction_base_price ? `₹${p.auction_base_price}` : 'Not Set'}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>OVR:</span>{' '}
                      <strong className="font-mono" style={{ color: 'var(--color-primary)' }}>
                        {overall ?? '—'}
                      </strong>
                    </div>
                    <div className="flex items-center gap-1 truncate">
                      <Calendar className="h-3 w-3 shrink-0" style={{ color: 'var(--text-muted)' }} />
                      <span>{regDate}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold disabled:opacity-40"
              style={{ borderColor: 'var(--border-card)' }}
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </button>
            <span className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold disabled:opacity-40"
              style={{ borderColor: 'var(--border-card)' }}
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </main>

      {/* READ-ONLY PLAYER DETAILS MODAL */}
      {viewingPlayer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="broadcast-card max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-card)' }}>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--color-accent)' }}>
                  Read-Only Player Profile
                </span>
                <span
                  className="rounded px-2 py-0.5 font-mono text-xs font-bold text-white"
                  style={{ backgroundColor: 'var(--color-primary)' }}
                >
                  {viewingPlayer.player_id}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setViewingPlayer(null)}
                className="rounded-lg p-1.5 hover:opacity-75"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
              <div
                className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 font-display text-3xl font-extrabold text-white"
                style={{
                  borderColor: 'var(--color-accent)',
                  background: 'linear-gradient(135deg, #2675F5 0%, #101C35 100%)',
                }}
              >
                {viewingPlayer.profile_photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={viewingPlayer.profile_photo} alt={viewingPlayer.full_name} className="h-full w-full object-cover" />
                ) : (
                  getInitials(viewingPlayer.full_name)
                )}
              </div>

              <div className="flex-1 text-center sm:text-left">
                <h2 className="font-display text-3xl font-extrabold uppercase">{viewingPlayer.full_name}</h2>
                <div className="mt-1 flex flex-wrap items-center justify-center gap-2 text-xs sm:justify-start" style={{ color: 'var(--text-muted)' }}>
                  <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--color-primary)' }}>
                    <Shield className="h-3.5 w-3.5" /> {viewingPlayer.playing_role}
                  </span>
                  {viewingPlayer.city && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {viewingPlayer.city}
                    </span>
                  )}
                  <span>• {viewingPlayer.experience}</span>
                </div>
                <p className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                  {viewingPlayer.batting_style} Bat • {viewingPlayer.bowling_style} • Pos: {viewingPlayer.preferred_position}
                </p>
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-xs font-bold" style={{ backgroundColor: 'var(--bg-elevated)', color: viewingPlayer.auction_base_price ? 'var(--color-accent)' : '#F87171' }}>
                  Auction Base Price: {viewingPlayer.auction_base_price ? `₹${viewingPlayer.auction_base_price}` : 'BASE PRICE NOT SET'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center">
              {[
                { label: 'OVR', val: getOverallFromProfile(viewingPlayer) },
                { label: 'BAT', val: viewingPlayer.batting_rating != null ? viewingPlayer.batting_rating * 10 : null },
                { label: 'BOWL', val: viewingPlayer.bowling_rating != null ? viewingPlayer.bowling_rating * 10 : null },
                { label: 'FIELD', val: viewingPlayer.fielding_rating != null ? viewingPlayer.fielding_rating * 10 : null },
              ].map((s) => (
                <div key={s.label} className="rounded-xl p-2.5" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                  <div className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>{s.label}</div>
                  <div className="font-mono text-lg font-black" style={{ color: 'var(--color-primary)' }}>{s.val ?? '—'}</div>
                </div>
              ))}
            </div>

            {viewingPerf && (
              <div className="rounded-2xl border p-4 space-y-2" style={{ borderColor: 'var(--border-card)', backgroundColor: 'var(--bg-elevated)' }}>
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--color-primary)' }}>
                  <Award className="h-4 w-4" /> Performance Statistics
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs sm:grid-cols-6">
                  <div><span style={{ color: 'var(--text-muted)' }}>Matches:</span> <strong className="font-mono">{viewingPerf.matches_played}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Runs:</span> <strong className="font-mono">{viewingPerf.total_runs}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>SR:</span> <strong className="font-mono">{viewingPerf.strike_rate}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Wkts:</span> <strong className="font-mono">{viewingPerf.total_wickets}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Econ:</span> <strong className="font-mono">{viewingPerf.economy_rate}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>MoM:</span> <strong className="font-mono">{viewingPerf.mom_awards}</strong></div>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Match History
              </div>
              {viewingHistory.length === 0 ? (
                <p className="rounded-xl p-4 text-center text-xs" style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)' }}>
                  No match history recorded yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {viewingHistory.slice(0, 5).map((m) => (
                    <div key={m.id} className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                      <div>
                        <div className="font-semibold">{m.match_name}</div>
                        <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{m.match_date}</div>
                      </div>
                      <div className="font-mono font-bold" style={{ color: 'var(--color-accent)' }}>
                        {m.runs_scored}({m.balls_faced}) • {m.wickets_taken} wkts
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setRemoveError(null);
                  setConfirmRemove(viewingPlayer);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-2 text-xs font-bold uppercase text-red-400 hover:bg-red-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove Player
              </button>
              <button
                type="button"
                onClick={() => setViewingPlayer(null)}
                className="rounded-xl px-5 py-2 text-xs font-bold uppercase text-white"
                style={{ backgroundColor: 'var(--color-primary)' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM REMOVE PLAYER MODAL */}
      {confirmRemove && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="broadcast-card w-full max-w-md rounded-2xl p-6 space-y-4 shadow-2xl">
            <h3 className="font-display text-2xl font-bold uppercase">Remove Registered Player?</h3>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Are you sure you want to remove{' '}
              <strong style={{ color: 'var(--text-primary)' }}>{confirmRemove.full_name}</strong>{' '}
              (<span className="font-mono">{confirmRemove.player_id}</span>) from the registered players list?
            </p>
            {removeError && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                {removeError}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={removing}
                onClick={() => setConfirmRemove(null)}
                className="rounded-xl border px-4 py-2 text-xs font-bold uppercase"
                style={{ borderColor: 'var(--border-card)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={removing}
                onClick={handleConfirmRemove}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-black uppercase text-white hover:bg-red-500 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {removing ? 'Removing...' : 'Remove Player'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
