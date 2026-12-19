'use client';

import React, { Suspense, use } from 'react';
import { Navbar } from '@/components/Navbar';
import { AuctionRoom } from '@/components/AuctionRoom';
import { useAuctionStore } from '@/lib/store';

function LiveAuctionContent({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const { hydrated } = useAuctionStore();

  if (!hydrated) {
    return <div className="mx-auto max-w-7xl flex-1 p-8 text-slate-400">Connecting to auction room...</div>;
  }

  return <AuctionRoom roomCode={code} />;
}

export default function LiveAuctionPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <Suspense fallback={<div className="mx-auto max-w-7xl flex-1 p-8 text-slate-400">Loading auction room...</div>}>
        <LiveAuctionContent params={params} />
      </Suspense>
    </div>
  );
}
