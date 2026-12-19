'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Calendar, Shield, Users } from 'lucide-react';
import type { AuctionBundle } from '@/types/auction';

export function AuctionCard({ bundle }: { bundle: AuctionBundle }) {
  const { auction, teams, players, settings } = bundle;

  const statusStyles: Record<string, string> = {
    live: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/40',
    paused: 'bg-amber-500/15 text-amber-300 ring-amber-500/40',
    lobby: 'bg-sky-500/15 text-sky-300 ring-sky-500/40',
    completed: 'bg-slate-500/15 text-slate-300 ring-slate-500/30',
    cancelled: 'bg-red-500/15 text-red-300 ring-red-500/30',
  };

  const targetHref =
    auction.status === 'completed'
      ? `/auction/${auction.room_code}/results`
      : auction.status === 'live' || auction.status === 'paused'
        ? `/auction/${auction.room_code}`
        : `/auction/${auction.room_code}/lobby`;

  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0d1117] p-5 transition hover:border-emerald-500/40 hover:bg-[#111720]">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="rounded-md bg-white/5 px-2.5 py-1 font-mono text-xs font-bold tracking-widest text-amber-400 ring-1 ring-white/10">
            #{auction.room_code}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ring-1 ${
              statusStyles[auction.status] ?? statusStyles.lobby
            }`}
          >
            {auction.status === 'live' ? '● LIVE NOW' : auction.status}
          </span>
        </div>

        <h3 className="font-display text-2xl font-bold tracking-wide text-white group-hover:text-emerald-300 transition">
          {auction.match_name}
        </h3>

        <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-1.5 rounded-lg bg-[#141922] px-2.5 py-2">
            <Users className="h-3.5 w-3.5 text-emerald-400" />
            <span>{players.length} Players</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg bg-[#141922] px-2.5 py-2">
            <Shield className="h-3.5 w-3.5 text-amber-400" />
            <span>{teams.length} Teams</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg bg-[#141922] px-2.5 py-2">
            <Calendar className="h-3.5 w-3.5 text-sky-400" />
            <span>{settings.timer_seconds}s</span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
          Mode: <strong className="text-slate-200">{auction.bidding_mode}</strong>
        </span>
        <Link
          href={targetHref}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-3 py-1.5 text-xs font-bold text-white transition group-hover:bg-emerald-500 group-hover:text-slate-950"
        >
          {auction.status === 'completed' ? 'View Results' : 'Enter Room'}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

