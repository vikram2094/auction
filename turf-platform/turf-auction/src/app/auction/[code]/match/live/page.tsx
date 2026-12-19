'use client';

import React, { Suspense, use, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Maximize2, Minimize2 } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { LiveScoreboard } from '@/components/LiveScoreboard';
import { useAuctionStore } from '@/lib/store';

function LiveScoreReadOnlyContent({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const { getAuctionByCode, getMatchByCode, hydrated } = useAuctionStore();
  const [tvMode, setTvMode] = useState(false);

  const auction = getAuctionByCode(code);
  const matchBundle = getMatchByCode(code);

  if (!hydrated) {
    return <div className="p-8" style={{ color: 'var(--text-muted)' }}>Connecting to live scoreboard...</div>;
  }

  if (!auction || !matchBundle) {
    return (
      <div className="mx-auto max-w-lg p-8 text-center">
        <h1 className="font-display text-3xl font-bold">NO LIVE MATCH YET</h1>
        <Link href={`/auction/${code}/results`} className="mt-4 inline-block underline" style={{ color: 'var(--color-primary)' }}>
          Back to Results
        </Link>
      </div>
    );
  }

  return (
    <div
      className={
        tvMode
          ? 'fixed inset-0 z-50 overflow-y-auto bg-[#080F20] p-6 text-[#F4F7FC]'
          : 'mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6'
      }
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        {!tvMode ? (
          <Link
            href={`/auction/${auction.auction.room_code}/match`}
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider hover:underline"
            style={{ color: 'var(--color-primary)' }}
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Scorer Console
          </Link>
        ) : (
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#51C8F5]">
            READ-ONLY TV SCOREBOARD
          </span>
        )}

        <button
          type="button"
          onClick={() => setTvMode((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold uppercase text-white"
          style={{ backgroundColor: 'var(--color-primary)' }}
        >
          {tvMode ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          {tvMode ? 'Exit Full Screen' : 'TV / Projector Mode'}
        </button>
      </div>

      <LiveScoreboard auction={auction} matchBundle={matchBundle} tvMode={tvMode} />
    </div>
  );
}

export default function LiveScoreReadOnlyPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <Suspense fallback={<div className="p-8">Loading scoreboard...</div>}>
        <LiveScoreReadOnlyContent params={params} />
      </Suspense>
    </div>
  );
}

