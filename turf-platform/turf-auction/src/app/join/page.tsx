'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, QrCode, User } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useAuctionStore } from '@/lib/store';

export default function JoinAuctionPage({ initialCode = '' }: { initialCode?: string }) {
  const router = useRouter();
  const { joinAuction, user, getAuctionByCode } = useAuctionStore();
  const [roomCode, setRoomCode] = useState(initialCode.toUpperCase());
  const [displayName, setDisplayName] = useState(user?.display_name || '');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const previewAuction = roomCode.trim().length >= 4 ? getAuctionByCode(roomCode) : null;

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await joinAuction(roomCode, displayName, 'player');
    setLoading(false);
    if (!res.ok || !res.roomCode) {
      setError(res.error || 'Could not join room.');
      return;
    }
    const target = getAuctionByCode(res.roomCode);
    if (target?.auction.status === 'live' || target?.auction.status === 'paused') {
      router.push(`/auction/${res.roomCode}`);
    } else if (target?.auction.status === 'completed') {
      router.push(`/auction/${res.roomCode}/results`);
    } else {
      router.push(`/auction/${res.roomCode}/lobby`);
    }
  };

  const inputStyle = {
    backgroundColor: 'var(--bg-elevated)',
    borderColor: 'var(--border-card)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
        <div className="broadcast-card rounded-3xl p-6 shadow-2xl sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-2xl"
              style={{ backgroundColor: 'rgba(38, 117, 245, 0.16)', color: 'var(--color-primary)' }}
            >
              <QrCode className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-extrabold uppercase tracking-wide">
                JOIN AUCTION
              </h1>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Enter your room code &amp; player name
              </p>
            </div>
          </div>

          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Room Code
              </label>
              <input
                type="text"
                required
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="TURF24"
                maxLength={8}
                style={{ ...inputStyle, color: 'var(--color-primary)' }}
                className="w-full rounded-xl border px-4 py-3 text-center font-mono text-xl font-black uppercase tracking-[0.25em] focus:outline-none"
              />
            </div>

            {previewAuction && (
              <div
                className="rounded-xl border px-3.5 py-2.5 text-xs"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'rgba(38, 117, 245, 0.10)',
                }}
              >
                Found: <strong>{previewAuction.auction.match_name}</strong> ({previewAuction.players.length}{' '}
                players • {previewAuction.teams.length} teams)
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Your Player Name
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Siddharth Rao"
                  style={inputStyle}
                  className="w-full rounded-xl border py-2.5 pl-10 pr-3.5 text-sm focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-400">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-black uppercase tracking-wider text-white shadow-lg transition hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              {loading ? 'Joining...' : 'Join Player Lobby'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
