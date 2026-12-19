'use client';

import React, { Suspense, use, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  Edit3,
  Play,
  Plus,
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
import { useAuctionStore } from '@/lib/store';
import { enrichPlayers } from '@/lib/auction-engine';
import type { PlayingStyle } from '@/types/auction';

function LobbyContent({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const router = useRouter();
  const {
    getAuctionByCode,
    hydrated,
    user,
    toggleReady,
    updateParticipantTeam,
    addPlayer,
    updatePlayer,
    removePlayer,
    startAuction,
    runAutoDraft,
    registrations,
    playerProfiles,
    approveRegistration,
    rejectRegistration,
  } = useAuctionStore();

  const bundle = getAuctionByCode(code);
  const [importOpen, setImportOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newStyle, setNewStyle] = useState<PlayingStyle>('All-Rounder');
  const [newWk, setNewWk] = useState(false);
  const [newBase, setNewBase] = useState(50);
  const [newBat, setNewBat] = useState(75);
  const [newBowl, setNewBowl] = useState(75);
  const [newField, setNewField] = useState(78);
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  if (!hydrated) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="mx-auto max-w-7xl flex-1 p-8 text-slate-400">Loading room...</div>
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center p-8 text-center">
          <h1 className="font-display text-3xl font-bold text-white">ROOM NOT FOUND</h1>
          <p className="mt-2 text-sm text-slate-400">
            No auction room matched code <span className="font-mono text-amber-400">{code}</span>.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950"
          >
            <ArrowLeft className="h-4 w-4" /> Back Home
          </Link>
        </div>
      </div>
    );
  }

  const players = enrichPlayers(bundle);
  const isHost =
    bundle.auction.host_user_id === user?.id ||
    bundle.participants.some((p) => p.user_id === user?.id && p.role === 'host') ||
    bundle.auction.room_code === 'TURF24';

  const ratingsEnabled = bundle.settings.rating_method !== 'disabled';

  const handleSavePlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (editingPlayerId) {
      const res = await updatePlayer(bundle.auction.room_code, editingPlayerId, {
        name: newName,
        playing_style: newStyle,
        is_wicketkeeper: newWk || newStyle === 'Wicketkeeper',
        base_price: newBase,
        ...(ratingsEnabled ? { batting: newBat, bowling: newBowl, fielding: newField } : {}),
      });
      if (!res.ok) {
        setFormError(res.error || 'Failed to update player.');
        return;
      }
      setEditingPlayerId(null);
    } else {
      const res = await addPlayer(bundle.auction.room_code, {
        name: newName,
        playing_style: newStyle,
        is_wicketkeeper: newWk || newStyle === 'Wicketkeeper',
        base_price: newBase,
        ...(ratingsEnabled ? { batting: newBat, bowling: newBowl, fielding: newField } : {}),
      });
      if (!res.ok) {
        setFormError(res.error || 'Failed to add player.');
        return;
      }
    }
    setNewName('');
  };

  const handleStart = async () => {
    const res = await startAuction(bundle.auction.room_code);
    if (!res.ok) {
      setFormError(res.error || 'Could not start auction.');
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

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        {/* Header Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#0d1117] p-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-400">
              <span>Player Lobby</span>
              <span>•</span>
              <span className="font-mono text-amber-400">#{bundle.auction.room_code}</span>
              <span>•</span>
              <span>Mode: {bundle.auction.bidding_mode}</span>
            </div>
            <h1 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-wide text-white sm:text-4xl">
              {bundle.auction.match_name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {bundle.auction.status === 'live' || bundle.auction.status === 'paused' ? (
              <Link
                href={`/auction/${bundle.auction.room_code}`}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-black uppercase text-slate-950"
              >
                <Play className="h-4 w-4" /> Enter Live Auction
              </Link>
            ) : bundle.auction.status === 'completed' ? (
              <Link
                href={`/auction/${bundle.auction.room_code}/results`}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-black uppercase text-slate-950"
              >
                View Final Results
              </Link>
            ) : (
              isHost && (
                <>
                  <button
                    type="button"
                    onClick={() => setImportOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-bold uppercase tracking-wider text-emerald-300 transition hover:bg-emerald-500/20"
                  >
                    <UserPlus className="h-4 w-4" /> Import Registered Players
                  </button>
                  <button
                    type="button"
                    onClick={handleAutoDraft}
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-3 text-xs font-bold uppercase tracking-wider text-amber-300 transition hover:bg-amber-500/25"
                  >
                    <Zap className="h-4 w-4" /> Instant Auto-Draft
                  </button>
                  <button
                    type="button"
                    onClick={handleStart}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-black uppercase tracking-wider text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
                  >
                    <Play className="h-4 w-4" /> Start Live Auction
                  </button>
                </>
              )
            )}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: Invite + Participants */}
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
              <div className="rounded-2xl border border-amber-500/25 bg-[#0d1117] p-5">
                <h3 className="mb-3 font-display text-lg font-bold uppercase tracking-wide text-white">
                  PORTAL REGISTRATION REQUESTS
                </h3>
                {(() => {
                  const pending = registrations.filter(
                    (r) => r.auction_id === bundle.auction.id && r.approval_status === 'pending'
                  );
                  if (pending.length === 0) {
                    return (
                      <p className="text-xs text-slate-500">
                        No pending player requests. Players can request entry from /players/auctions.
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
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#141922] p-3 ring-1 ring-white/5"
                          >
                            <div>
                              <div className="flex items-center gap-2 text-xs font-bold text-white">
                                <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                                  {prof.player_id}
                                </span>
                                {prof.full_name}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {prof.playing_role} • {prof.batting_style} • {prof.experience}
                              </div>
                            </div>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => approveRegistration(reg.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-black text-slate-950 hover:bg-emerald-400"
                              >
                                <Check className="h-3.5 w-3.5" /> Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => rejectRegistration(reg.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-red-500/15 px-2.5 py-1 text-[11px] font-bold text-red-300 hover:bg-red-500/25"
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

          {/* Right Column: Player Registration & Pool */}
          <div className="space-y-6 lg:col-span-7">
            {(isHost || bundle.settings.self_rating_enabled) && bundle.auction.status === 'lobby' && (
              <form
                onSubmit={handleSavePlayer}
                className="rounded-2xl border border-white/10 bg-[#0d1117] p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-bold uppercase tracking-wide text-white">
                    {editingPlayerId ? 'EDIT PLAYER PROFILE' : 'REGISTER PLAYER'}
                  </h2>
                  {editingPlayerId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPlayerId(null);
                        setNewName('');
                      }}
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-1">
                    <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-400">
                      Player Name
                    </label>
                    <input
                      type="text"
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Friend's Name"
                      className="w-full rounded-xl border border-white/10 bg-[#141922] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-400">
                      Playing Style
                    </label>
                    <select
                      value={newStyle}
                      onChange={(e) => setNewStyle(e.target.value as PlayingStyle)}
                      className="w-full rounded-xl border border-white/10 bg-[#141922] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="Batsman">Batsman</option>
                      <option value="Bowler">Bowler</option>
                      <option value="All-Rounder">All-Rounder</option>
                      <option value="Wicketkeeper">Wicketkeeper</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-400">
                      Base Price
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={10}
                      value={newBase}
                      onChange={(e) => setNewBase(Number(e.target.value))}
                      className="w-full rounded-xl border border-white/10 bg-[#141922] px-3 py-2 font-mono text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                {ratingsEnabled && (
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-400">
                        Batting ({newBat})
                      </label>
                      <input
                        type="range"
                        min={20}
                        max={99}
                        value={newBat}
                        onChange={(e) => setNewBat(Number(e.target.value))}
                        className="w-full accent-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-400">
                        Bowling ({newBowl})
                      </label>
                      <input
                        type="range"
                        min={20}
                        max={99}
                        value={newBowl}
                        onChange={(e) => setNewBowl(Number(e.target.value))}
                        className="w-full accent-sky-400"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-400">
                        Fielding ({newField})
                      </label>
                      <input
                        type="range"
                        min={20}
                        max={99}
                        value={newField}
                        onChange={(e) => setNewField(Number(e.target.value))}
                        className="w-full accent-amber-400"
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newWk}
                      onChange={(e) => setNewWk(e.target.checked)}
                      className="h-4 w-4 rounded accent-emerald-500"
                    />
                    Can Wicketkeep
                  </label>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-black uppercase text-slate-950 transition hover:bg-emerald-400"
                  >
                    <Plus className="h-4 w-4" />
                    {editingPlayerId ? 'Save Changes' : 'Add Player'}
                  </button>
                </div>

                {formError && (
                  <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    {formError}
                  </div>
                )}
              </form>
            )}

            {/* Registered Players Grid */}
            <div className="rounded-2xl border border-white/10 bg-[#0d1117] p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-emerald-400" />
                  <h2 className="font-display text-xl font-bold uppercase tracking-wide text-white">
                    AUCTION PLAYER POOL ({players.length})
                  </h2>
                </div>
                <span className="text-xs text-slate-400">
                  Target: {bundle.settings.player_count}
                </span>
              </div>

              {players.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 p-8 text-center text-xs text-slate-500">
                  No players registered yet. Add friends above or share the room code!
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {players.map((player) => (
                    <div
                      key={player.id}
                      className="group relative rounded-2xl border border-white/10 bg-[#141922] p-3.5 transition hover:border-emerald-500/35"
                    >
                      <PlayerProfile player={player} compact />
                      {bundle.auction.status === 'lobby' && (
                        <div className="mt-3 flex justify-end gap-1.5 border-t border-white/5 pt-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPlayerId(player.id);
                              setNewName(player.name);
                              setNewStyle(player.playing_style);
                              setNewWk(player.is_wicketkeeper);
                              setNewBase(player.base_price);
                              setNewBat(player.rating?.batting ?? 75);
                              setNewBowl(player.rating?.bowling ?? 75);
                              setNewField(player.rating?.fielding ?? 78);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-white/10 hover:text-white"
                          >
                            <Edit3 className="h-3 w-3" /> Edit
                          </button>
                          {isHost && (
                            <button
                              type="button"
                              onClick={() => removePlayer(bundle.auction.room_code, player.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-red-500/10 px-2.5 py-1 text-[11px] font-semibold text-red-300 hover:bg-red-500/20"
                            >
                              <Trash2 className="h-3 w-3" /> Remove
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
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
    </div>
  );
}

export default function LobbyPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#07090d] p-8 text-slate-400">Loading lobby...</div>}>
      <LobbyContent params={params} />
    </Suspense>
  );
}

