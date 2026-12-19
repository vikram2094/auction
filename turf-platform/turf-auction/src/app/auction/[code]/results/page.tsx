'use client';

import React, { Suspense, use, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Award, TrendingDown, UserX } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { ResultCard } from '@/components/ResultCard';
import { TeamCard } from '@/components/TeamCard';
import { PlayerProfile } from '@/components/PlayerProfile';
import { useAuctionStore } from '@/lib/store';
import { enrichPlayers, enrichTeams } from '@/lib/auction-engine';

function ResultsContent({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const { getAuctionByCode, getMatchByCode, syncRoomFromServer, hydrated } = useAuctionStore();
  const bundle = getAuctionByCode(code);
  const existingMatch = getMatchByCode(code);

  useEffect(() => {
    syncRoomFromServer(code);
  }, [code, syncRoomFromServer]);

  if (!hydrated) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="p-8" style={{ color: 'var(--text-muted)' }}>Loading results...</div>
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="p-8 text-center">Auction room not found.</div>
      </div>
    );
  }

  const teams = enrichTeams(bundle);
  const players = enrichPlayers(bundle);
  const soldEntries = bundle.team_players
    .map((tp) => ({
      tp,
      player: players.find((p) => p.id === tp.player_id),
      team: teams.find((t) => t.id === tp.team_id),
    }))
    .filter((x) => x.player && x.team)
    .sort((a, b) => b.tp.purchase_price - a.tp.purchase_price);

  const highestSold = soldEntries[0] ?? null;
  const lowestSold = soldEntries.length > 0 ? soldEntries[soldEntries.length - 1] : null;
  const unsoldPlayers = players.filter(
    (p) => !bundle.team_players.some((tp) => tp.player_id === p.id)
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/auction/${bundle.auction.room_code}/teams`}
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider hover:underline"
            style={{ color: 'var(--color-primary)' }}
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Team Comparison
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={
                existingMatch
                  ? `/auction/${bundle.auction.room_code}/match`
                  : `/auction/${bundle.auction.room_code}/match/setup`
              }
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-lg transition hover:opacity-90"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              🏏 {existingMatch ? 'OPEN LIVE SCORING' : 'START MATCH / LIVE SCORING'}
            </Link>
            {existingMatch && (
              <Link
                href={`/auction/${bundle.auction.room_code}/match/live`}
                className="broadcast-card rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider"
                style={{ color: 'var(--color-accent)' }}
              >
                Watch Live Scoreboard
              </Link>
            )}
            <Link
              href="/"
              className="broadcast-card rounded-xl px-4 py-2 text-xs font-bold transition hover:opacity-80"
            >
              Back to Home
            </Link>
          </div>
        </div>

        <ResultCard bundle={bundle} teams={teams} />

        <div className="grid gap-4 md:grid-cols-2">
          <div className="broadcast-card rounded-2xl p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--color-primary)' }}>
              <Award className="h-4 w-4" /> Highest-Priced Player
            </div>
            {highestSold ? (
              <div className="mt-3 flex items-center justify-between">
                <div>
                  <div className="font-display text-3xl font-extrabold">{highestSold.player!.name}</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Drafted by <strong style={{ color: 'var(--color-primary)' }}>{highestSold.team!.name}</strong>
                  </div>
                </div>
                <div className="font-mono text-3xl font-black" style={{ color: 'var(--color-accent)' }}>
                  {highestSold.tp.purchase_price} Cr
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>No players sold yet.</p>
            )}
          </div>

          <div className="broadcast-card rounded-2xl p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--color-accent)' }}>
              <TrendingDown className="h-4 w-4" /> Best Value / Lowest-Priced
            </div>
            {lowestSold ? (
              <div className="mt-3 flex items-center justify-between">
                <div>
                  <div className="font-display text-3xl font-extrabold">{lowestSold.player!.name}</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Drafted by <strong style={{ color: 'var(--color-primary)' }}>{lowestSold.team!.name}</strong>
                  </div>
                </div>
                <div className="font-mono text-3xl font-black" style={{ color: 'var(--color-primary)' }}>
                  {lowestSold.tp.purchase_price} Cr
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>No players sold yet.</p>
            )}
          </div>
        </div>

        <div>
          <h2 className="mb-4 font-display text-2xl font-extrabold uppercase tracking-wide">
            FINAL TEAM SQUADS
          </h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {teams.map((team) => (
              <TeamCard
                key={team.id}
                team={team}
                minSquadSize={bundle.settings.min_squad_size}
                maxSquadSize={bundle.settings.max_squad_size}
              />
            ))}
          </div>
        </div>

        {unsoldPlayers.length > 0 && (
          <div className="broadcast-card rounded-2xl p-5">
            <div className="mb-4 flex items-center gap-2">
              <UserX className="h-4 w-4 text-red-400" />
              <h3 className="font-display text-xl font-bold uppercase tracking-wide">
                UNSOLD PLAYERS ({unsoldPlayers.length})
              </h3>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {unsoldPlayers.map((p) => (
                <div key={p.id} className="rounded-xl p-3" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                  <PlayerProfile player={p} compact />
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function ResultsPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen p-8">Loading results...</div>}>
      <ResultsContent params={params} />
    </Suspense>
  );
}
