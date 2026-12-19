'use client';

import React, { Suspense, use, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  Play,
  Trash2,
  UserPlus,
  Users,
  X,
  Zap,
  ArrowLeft,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { QRCodeInvitation } from '@/components/QRCodeInvitation';
import { ParticipantList } from '@/components/ParticipantList';
import { PlayerProfile } from '@/components/PlayerProfile';
import { ImportRegisteredPlayersModal } from '@/components/ImportRegisteredPlayersModal';
import { ReadOnlyPlayerDetailsModal } from '@/components/ReadOnlyPlayerDetailsModal';
import { useAuctionStore } from '@/lib/store';
import { enrichPlayers } from '@/lib/auction-engine';
import type { PlayerWithDetails } from '@/types/auction';

function LobbyContent({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const router = useRouter();
  const {
    getAuctionByCode,
    hydrated,
    user,
    toggleReady,
    updateParticipantTeam,
    updateAuctionPlayerBasePrice,
    removePlayer,
    startAuction,
    runAutoDraft,
    registrations,
    playerProfiles,
    searchPublicPlayerProfiles,
    approveRegistration,
    rejectRegistration,
  } = useAuctionStore();

  const bundle = getAuctionByCode(code);
  const [importOpen, setImportOpen] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerWithDetails | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  if (!hydrated) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="mx-auto max-w-7xl flex-1 p-8" style={{ color: 'var(--text-muted)' }}>Loading room...</div>
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center p-8 text-center">
          <h1 className="font-display text-3xl font-bold">ROOM NOT FOUND</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
            No auction room matched code <span className="font-mono" style={{ color: 'var(--color-primary)' }}>{code}</span>.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            <ArrowLeft className="h-4 w-4" /> Back Home
          </Link>
        </div>
      </div>
    );
  }

  const players = enrichPlayers(bundle);
  const publicProfiles = searchPublicPlayerProfiles('');
  const publicProfileById = new Map(publicProfiles.map((p) => [p.id, p]));

  const isHost =
    bundle.auction.host_user_id === user?.id ||
    bundle.participants.some((p) => p.user_id === user?.id && p.role === 'host') ||
    bundle.auction.room_code === 'TURF24';

  const handleStart = async () => {
    setActionError(null);
    const res = await startAuction(bundle.auction.room_code);
    if (!res.ok) {
      setActionError(res.error || 'Could not start auction.');
      return;
    }
    if (bundle.auction.bidding_mode === 'auto') {
      router.push(`/auction/${bundle.auction.room_code}/results`);
    } else {
      router.push(`/auction/${bundle.auction.room_code}`);
    }
  };

  const handleAutoDraft = async () => {
    const res = await runAutoDraft(bundle.auction.room_code);
    if (res.ok) {
      router.push(`/auction/${bundle.auction.room_code}/results`);
    }
  };

  const selectedPortalProfile =
    selectedPlayer?.player_profile_id
      ? publicProfileById.get(selectedPlayer.player_profile_id) ?? null
      : null;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <div className="broadcast-card mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--color-accent)' }}>
              <span>Player Lobby</span>
              <span>•</span>
              <span className="font-mono" style={{ color: 'var(--color-primary)' }}>#{bundle.auction.room_code}</span>
              <span>•</span>
              <span>Mode: {bundle.auction.bidding_mode}</span>
            </div>
            <h1 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-wide sm:text-4xl">
              {bundle.auction.match_name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {bundle.auction.status === 'live' || bundle.auction.status === 'paused' ? (
              <Link
                href={`/auction/${bundle.auction.room_code}`}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-black uppercase text-white"
                style={{ backgroundColor: 'var(--color-primary)' }}
              >
                <Play className="h-4 w-4" /> Enter Live Auction
              </Link>
            ) : bundle.auction.status === 'completed' ? (
              <Link
                href={`/auction/${bundle.auction.room_code}/results`}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-black uppercase text-white"
                style={{ backgroundColor: 'var(--color-primary)' }}
              >
                View Final Results
              </Link>
            ) : (
              isHost && (
                <>
                  <Link
                    href={`/auction/${bundle.auction.room_code}/select-players`}
                    className="inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold uppercase tracking-wider transition"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'rgba(38, 117, 245, 0.12)',
                      color: 'var(--color-primary)',
                    }}
                  >
                    <UserPlus className="h-4 w-4" /> Select Players &amp; Base Prices
                  </Link>
                  <button
                    type="button"
                    onClick={handleAutoDraft}
                    className="inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold uppercase tracking-wider transition"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'rgba(81, 200, 245, 0.12)',
                      color: 'var(--color-accent)',
                    }}
                  >
                    <Zap className="h-4 w-4" /> Instant Auto-Draft
                  </button>
                  <button
                    type="button"
                    onClick={handleStart}
                    className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-black uppercase tracking-wider text-white shadow-lg transition hover:opacity-90"
                    style={{ backgroundColor: 'var(--color-primary)' }}
                  >
                    <Play className="h-4 w-4" /> Start Live Auction
                  </button>
                </>
              )
            )}
          </div>
        </div>

        {actionError && (
          <div className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-400">
            {actionError}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <QRCodeInvitation
              roomCode={bundle.auction.room_code}
              matchName={bundle.auction.match_name}
            />

            <ParticipantList
              participants={bundle.participants}
              teams={bundle.teams}
              isHost={isHost}
              onToggleReady={(pid) => toggleReady(bundle.auction.room_code, pid)}
              onAssignTeam={(pid, tid, role) =>
                updateParticipantTeam(bundle.auction.room_code, pid, tid, role)
              }
            />

            {isHost && (
              <div className="broadcast-card rounded-2xl p-5">
                <h3 className="mb-3 font-display text-lg font-bold uppercase tracking-wide">
                  PORTAL REGISTRATION REQUESTS
                </h3>
                {(() => {
                  const pending = registrations.filter(
                    (r) => r.auction_id === bundle.auction.id && r.approval_status === 'pending'
                  );
                  if (pending.length === 0) {
                    return (
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        No pending player requests. Use &ldquo;Import Players&rdquo; above to add registered players from Player Portal.
                      </p>
                    );
                  }
                  return (
                    <div className="space-y-2.5">
                      {pending.map((reg) => {
                        const prof = playerProfiles.find((p) => p.id === reg.player_profile_id);
                        if (!prof) return null;
                        return (
                          <div
                            key={reg.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl p-3"
                            style={{ backgroundColor: 'var(--bg-elevated)' }}
                          >
                            <div>
                              <div className="flex items-center gap-2 text-xs font-bold">
                                <span
                                  className="rounded px-1.5 py-0.5 font-mono text-[10px] text-white"
                                  style={{ backgroundColor: 'var(--color-primary)' }}
                                >
                                  {prof.player_id}
                                </span>
                                {prof.full_name}
                              </div>
                              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                                {prof.playing_role} • {prof.batting_style} • {prof.experience}
                              </div>
                            </div>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => approveRegistration(reg.id)}
                                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-black text-white"
                                style={{ backgroundColor: 'var(--color-primary)' }}
                              >
                                <Check className="h-3.5 w-3.5" /> Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => rejectRegistration(reg.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-red-500/15 px-2.5 py-1 text-[11px] font-bold text-red-400"
                              >
                                <X className="h-3.5 w-3.5" /> Reject
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          <div className="space-y-6 lg:col-span-7">
            <div className="broadcast-card rounded-2xl p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4" style={{ color: 'var(--color-primary)' }} />
                  <h2 className="font-display text-xl font-bold uppercase tracking-wide">
                    AUCTION PLAYER POOL ({players.length})
                  </h2>
                </div>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Click a player for read-only details • Target: {bundle.settings.player_count}
                </span>
              </div>

              <div
                className="mb-4 rounded-xl border px-3.5 py-2.5 text-xs"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'rgba(38, 117, 245, 0.08)',
                  color: 'var(--text-muted)',
                }}
              >
                Permanent player profiles, photos, and ratings are managed in{' '}
                <strong style={{ color: 'var(--color-primary)' }}>Player Portal</strong>. Hosts can
                import players, adjust auction-specific base prices, and approve participants here.
              </div>

              {players.length === 0 ? (
                <div
                  className="rounded-xl border border-dashed p-8 text-center text-xs"
                  style={{ borderColor: 'var(--border-card)', color: 'var(--text-muted)' }}
                >
                  No players in this auction yet. Click &ldquo;Import Players&rdquo; to add registered players!
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {players.map((player) => {
                    const linkedProfile = player.player_profile_id
                      ? publicProfileById.get(player.player_profile_id)
                      : null;
                    return (
                      <div
                        key={player.id}
                        className="rounded-2xl border p-3.5 transition hover:border-[#3985FF]/50"
                        style={{ borderColor: 'var(--border-card)', backgroundColor: 'var(--bg-elevated)' }}
                      >
                        <div
                          onClick={() => setSelectedPlayer(player)}
                          className="cursor-pointer"
                          title="View Read-Only Player Details"
                        >
                          <PlayerProfile
                            player={player}
                            playerCode={linkedProfile?.player_id ?? null}
                            compact
                          />
                        </div>

                        {bundle.auction.status === 'lobby' && isHost && (
                          <div
                            className="mt-3 flex items-center justify-between gap-2 border-t pt-2.5"
                            style={{ borderColor: 'var(--border-card)' }}
                          >
                            <label className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                              <span>Base:</span>
                              <input
                                type="number"
                                min={0}
                                step={10}
                                value={player.base_price}
                                onChange={(e) =>
                                  updateAuctionPlayerBasePrice(
                                    bundle.auction.room_code,
                                    player.id,
                                    Number(e.target.value)
                                  )
                                }
                                className="w-20 rounded-lg border px-2 py-1 font-mono text-xs focus:outline-none"
                                style={{
                                  backgroundColor: 'var(--bg-surface)',
                                  borderColor: 'var(--border-card)',
                                  color: 'var(--text-primary)',
                                }}
                              />
                            </label>

                            <button
                              type="button"
                              onClick={() => removePlayer(bundle.auction.room_code, player.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-red-500/10 px-2.5 py-1 text-[11px] font-semibold text-red-400 hover:bg-red-500/20"
                            >
                              <Trash2 className="h-3 w-3" /> Remove
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <ImportRegisteredPlayersModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        roomCode={bundle.auction.room_code}
        existingProfileIds={
          new Set(
            bundle.players
              .map((p) => p.player_profile_id)
              .filter((id): id is string => Boolean(id))
          )
        }
      />

      <ReadOnlyPlayerDetailsModal
        player={selectedPlayer}
        portalProfile={selectedPortalProfile}
        onClose={() => setSelectedPlayer(null)}
      />
    </div>
  );
}

export default function LobbyPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen p-8">Loading lobby...</div>}>
      <LobbyContent params={params} />
    </Suspense>
  );
}
