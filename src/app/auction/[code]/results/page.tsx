'use client';

import React, { Suspense, use } from 'react';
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
  const { getAuctionByCode, hydrated } = useAuctionStore();
  const bundle = getAuctionByCode(code);

  if (!hydrated) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="p-8 text-slate-400">Loading results...</div>
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="p-8 text-center text-slate-300">Auction room not found.</div>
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
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Team Comparison
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
          >
            Back to Home
          </Link>
        </div>

        <ResultCard bundle={bundle} teams={teams} />

        {/* Highlights: Highest & Lowest Priced */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-amber-500/30 bg-[#0d1117] p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-400">
              <Award className="h-4 w-4" /> Highest-Priced Player
            </div>
            {highestSold ? (
              <div className="mt-3 flex items-center justify-between">
                <div>
                  <div className="font-display text-3xl font-extrabold text-white">
                    {highestSold.player!.name}
                  </div>
                  <div className="text-xs text-slate-400">
                    Drafted by <strong className="text-emerald-400">{highestSold.team!.name}</strong>
                  </div>
                </div>
                <div className="font-mono text-3xl font-black text-amber-400">
                  {highestSold.tp.purchase_price} Cr
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">No players sold yet.</p>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0d1117] p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-sky-400">
              <TrendingDown className="h-4 w-4" /> Best Value / Lowest-Priced
            </div>
            {lowestSold ? (
              <div className="mt-3 flex items-center justify-between">
                <div>
                  <div className="font-display text-3xl font-extrabold text-white">
                    {lowestSold.player!.name}
                  </div>
                  <div className="text-xs text-slate-400">
                    Drafted by <strong className="text-emerald-400">{lowestSold.team!.name}</strong>
                  </div>
                </div>
                <div className="font-mono text-3xl font-black text-sky-400">
                  {lowestSold.tp.purchase_price} Cr
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">No players sold yet.</p>
            )}
          </div>
        </div>

        {/* All Team Squads */}
        <div>
          <h2 className="mb-4 font-display text-2xl font-extrabold uppercase tracking-wide text-white">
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

        {/* Unsold Players */}
        {unsoldPlayers.length > 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#0d1117] p-5">
            <div className="mb-4 flex items-center gap-2">
              <UserX className="h-4 w-4 text-red-400" />
              <h3 className="font-display text-xl font-bold uppercase tracking-wide text-white">
                UNSOLD PLAYERS ({unsoldPlayers.length})
              </h3>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {unsoldPlayers.map((p) => (
                <div key={p.id} className="rounded-xl bg-[#141922] p-3 ring-1 ring-white/5">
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
    <Suspense fallback={<div className="min-h-screen bg-[#07090d] p-8 text-slate-400">Loading results...</div>}>
      <ResultsContent params={params} />
    </Suspense>
  );
}

