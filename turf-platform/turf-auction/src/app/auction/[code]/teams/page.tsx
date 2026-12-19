'use client';

import React, { Suspense, use } from 'react';
import Link from 'next/link';
import { ArrowLeft, BarChart3, Trophy } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { TeamCard } from '@/components/TeamCard';
import { useAuctionStore } from '@/lib/store';
import { enrichTeams } from '@/lib/auction-engine';

function TeamsDashboardContent({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const { getAuctionByCode, hydrated } = useAuctionStore();
  const bundle = getAuctionByCode(code);

  if (!hydrated) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="p-8" style={{ color: 'var(--text-muted)' }}>Loading teams...</div>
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

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href={`/auction/${bundle.auction.room_code}`}
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider hover:underline"
              style={{ color: 'var(--color-primary)' }}
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Auction Room
            </Link>
            <h1 className="mt-1 font-display text-4xl font-extrabold uppercase tracking-wide">
              TEAM DASHBOARDS
            </h1>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{bundle.auction.match_name}</p>
          </div>

          <Link
            href={`/auction/${bundle.auction.room_code}/results`}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black uppercase text-white"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            <Trophy className="h-4 w-4" /> Final Results
          </Link>
        </div>

        <div className="broadcast-card rounded-2xl p-5">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-4 w-4" style={{ color: 'var(--color-accent)' }} />
            <h2 className="font-display text-xl font-bold uppercase tracking-wide">
              TEAM RATING COMPARISON
            </h2>
          </div>
          <div className="space-y-3">
            {teams.map((t) => (
              <div key={t.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold">
                    {t.name}{' '}
                    <span className="font-normal" style={{ color: 'var(--text-muted)' }}>({t.players.length} players)</span>
                  </span>
                  <span className="font-mono font-bold" style={{ color: 'var(--color-primary)' }}>
                    {t.avg_rating ? `${t.avg_rating} OVR` : 'No rated players'}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-500/20">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.min(100, t.avg_rating)}%`,
                      backgroundColor: t.color_hex,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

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
      </main>
    </div>
  );
}

export default function TeamsDashboardPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen p-8">Loading teams...</div>}>
      <TeamsDashboardContent params={params} />
    </Suspense>
  );
}
