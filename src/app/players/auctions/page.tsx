'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, Send, Trophy, XCircle } from 'lucide-react';
import { PlayerPortalNavbar } from '@/components/players/PlayerPortalNavbar';
import { useAuctionStore } from '@/lib/store';

export default function PlayerAuctionsPage() {
  const {
    getMyPlayerProfile,
    getAuctionByCode,
    auctions,
    registrations,
    requestJoinAuctionWithProfile,
  } = useAuctionStore();

  const profile = getMyPlayerProfile();
  const [code, setCode] = useState('');
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const preview = code.trim().length >= 4 ? getAuctionByCode(code) : null;
  const auctionById = new Map(Object.values(auctions).map((b) => [b.auction.id, b]));
  const myRegs = profile ? registrations.filter((r) => r.player_profile_id === profile.id) : [];

  const handleRequestJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const res = await requestJoinAuctionWithProfile(code);
    if (!res.ok) {
      setMessage({ type: 'err', text: res.error || 'Could not request join.' });
      return;
    }
    setMessage({
      type: 'ok',
      text: `Request sent for room #${res.roomCode}! Waiting for host approval.`,
    });
    setCode('');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <PlayerPortalNavbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 space-y-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
            Auction Entry
          </span>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase text-white">
            JOIN AN AUCTION
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Enter an invitation code from a TURF AUCTION host to request participation with your
            verified Player ID.
          </p>
        </div>

        {!profile ? (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-sm text-amber-100">
            You must{' '}
            <Link href="/players/register" className="font-bold underline">
              register your Player Profile
            </Link>{' '}
            before requesting to join an auction.
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleRequestJoin}
              className="rounded-2xl border border-white/10 bg-[#0d1117] p-6 space-y-4 lg:col-span-5"
            >
              <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-emerald-400">
                <Trophy className="h-4 w-4" /> Enter Auction Code
              </div>

              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="TURF24"
                maxLength={8}
                className="w-full rounded-xl border border-white/10 bg-[#141922] px-4 py-3 text-center font-mono text-xl font-black uppercase tracking-[0.25em] text-amber-400 focus:border-emerald-500 focus:outline-none"
              />

              {preview && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-100 space-y-1">
                  <div className="font-bold text-white">{preview.auction.match_name}</div>
                  <div>
                    {preview.teams.length} Teams • {preview.players.length} Players • Mode:{' '}
                    {preview.auction.bidding_mode}
                  </div>
                </div>
              )}

              {message && (
                <div
                  className={`rounded-xl px-3.5 py-2.5 text-xs ${
                    message.type === 'ok'
                      ? 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : 'border border-red-500/40 bg-red-500/10 text-red-300'
                  }`}
                >
                  {message.text}
                </div>
              )}

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-xs font-black uppercase tracking-wider text-slate-950 hover:bg-amber-400"
              >
                <Send className="h-4 w-4" /> Request Participation
              </button>
            </form>

            <div className="rounded-2xl border border-white/10 bg-[#0d1117] p-6 lg:col-span-7">
              <h2 className="mb-4 font-display text-2xl font-bold uppercase text-white">
                REGISTERED AUCTIONS ({myRegs.length})
              </h2>

              {myRegs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 p-8 text-center text-xs text-slate-500">
                  No auction requests yet. Try entering <span className="font-mono text-amber-400">TURF24</span>!
                </div>
              ) : (
                <div className="space-y-3">
                  {myRegs.map((reg) => {
                    const b = auctionById.get(reg.auction_id);
                    if (!b) return null;
                    return (
                      <div
                        key={reg.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#141922] p-3.5 ring-1 ring-white/5"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-amber-400">
                              #{b.auction.room_code}
                            </span>
                            <span className="font-semibold text-white">{b.auction.match_name}</span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Via: {reg.registration_status} • {new Date(reg.registered_at).toLocaleDateString()}
                          </div>
                        </div>

                        {reg.approval_status === 'approved' ? (
                          <Link
                            href={`/auction/${b.auction.room_code}/lobby`}
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300 ring-1 ring-emerald-500/30"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approved — Enter Lobby
                          </Link>
                        ) : reg.approval_status === 'rejected' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-3 py-1 text-xs font-bold text-red-300 ring-1 ring-red-500/30">
                            <XCircle className="h-3.5 w-3.5" /> Rejected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300 ring-1 ring-amber-500/30">
                            <Clock className="h-3.5 w-3.5" /> Pending Host Approval
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

