'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Calendar, Shield, Users } from 'lucide-react';
import type { AuctionBundle } from '@/types/auction';

export function AuctionCard({ bundle }: { bundle: AuctionBundle }) {
  const { auction, teams, players, settings } = bundle;

  const targetHref =
    auction.status === 'completed'
      ? `/auction/${auction.room_code}/results`
      : auction.status === 'live' || auction.status === 'paused'
        ? `/auction/${auction.room_code}`
        : `/auction/${auction.room_code}/lobby`;

  return (
    <div className="broadcast-card group relative flex flex-col justify-between rounded-2xl p-5 transition hover:border-[#3985FF]/50">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span
            className="rounded-md px-2.5 py-1 font-mono text-xs font-bold tracking-widest text-white"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            #{auction.room_code}
          </span>
          <span
            className="rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider"
            style={{
              backgroundColor:
                auction.status === 'live' ? 'rgba(53, 211, 242, 0.16)' : 'rgba(57, 133, 255, 0.14)',
              color: auction.status === 'live' ? 'var(--color-accent)' : 'var(--color-primary)',
            }}
          >
            {auction.status === 'live' ? '● LIVE NOW' : auction.status}
          </span>
        </div>

        <h3 className="font-display text-2xl font-bold tracking-wide transition group-hover:text-[#3985FF]">
          {auction.match_name}
        </h3>

        <div className="mt-3 grid grid-cols-3 gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
          <div className="flex items-center gap-1.5 rounded-lg p-2" style={{ backgroundColor: 'var(--bg-elevated)' }}>
            <Users className="h-3.5 w-3.5" style={{ color: 'var(--color-primary)' }} />
            <span>{players.length} Players</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg p-2" style={{ backgroundColor: 'var(--bg-elevated)' }}>
            <Shield className="h-3.5 w-3.5" style={{ color: 'var(--color-accent)' }} />
            <span>{teams.length} Teams</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg p-2" style={{ backgroundColor: 'var(--bg-elevated)' }}>
            <Calendar className="h-3.5 w-3.5" style={{ color: 'var(--color-primary)' }} />
            <span>{settings.timer_seconds}s</span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t pt-3" style={{ borderColor: 'var(--border-card)' }}>
        <span className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          Mode: <strong>{auction.bidding_mode}</strong>
        </span>
        <Link
          href={targetHref}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white transition hover:opacity-90"
          style={{ backgroundColor: 'var(--color-primary)' }}
        >
          {auction.status === 'completed' ? 'View Results' : 'Enter Room'}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
