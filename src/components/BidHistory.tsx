'use client';

import React from 'react';
import { History } from 'lucide-react';
import type { AuctionParticipant, Bid, Team } from '@/types/auction';

export function BidHistory({
  bids,
  teams,
  participants,
}: {
  bids: Bid[];
  teams: Team[];
  participants: AuctionParticipant[];
}) {
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const partMap = new Map(participants.map((p) => [p.id, p]));

  return (
    <div className="flex flex-col rounded-2xl border border-white/10 bg-[#0d1117] p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-amber-400" />
          <h3 className="font-display text-lg font-bold tracking-wide text-white">BID HISTORY</h3>
        </div>
        <span className="font-mono text-xs text-slate-400">{bids.length} bids</span>
      </div>

      {bids.length === 0 ? (
        <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-white/10 text-xs text-slate-500">
          Waiting for opening bid...
        </div>
      ) : (
        <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
          {bids.map((bid, idx) => {
            const team = teamMap.get(bid.team_id);
            const part = partMap.get(bid.participant_id);
            return (
              <div
                key={bid.id}
                className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs transition ${
                  idx === 0
                    ? 'border border-amber-500/35 bg-amber-500/10'
                    : 'bg-[#141922] ring-1 ring-white/5'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: team?.color_hex ?? '#10B981' }}
                  />
                  <div className="truncate">
                    <span className="font-bold text-white">{team?.name ?? 'Team'}</span>
                    {part && <span className="ml-1.5 text-slate-400">({part.display_name})</span>}
                  </div>
                </div>
                <span className="font-mono text-sm font-black text-amber-400">{bid.amount} Cr</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

