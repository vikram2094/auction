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
    <div className="broadcast-card flex flex-col rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4" style={{ color: 'var(--color-accent)' }} />
          <h3 className="font-display text-lg font-bold tracking-wide">BID HISTORY</h3>
        </div>
        <span className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
          {bids.length} bids
        </span>
      </div>

      {bids.length === 0 ? (
        <div
          className="flex h-36 items-center justify-center rounded-xl border border-dashed text-xs"
          style={{ borderColor: 'var(--border-card)', color: 'var(--text-muted)' }}
        >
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
                className="flex items-center justify-between rounded-xl border px-3 py-2 text-xs transition"
                style={{
                  borderColor: idx === 0 ? 'var(--color-primary)' : 'var(--border-card)',
                  backgroundColor: idx === 0 ? 'rgba(38, 117, 245, 0.12)' : 'var(--bg-elevated)',
                }}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: team?.color_hex ?? '#2675F5' }}
                  />
                  <div className="truncate">
                    <span className="font-bold">{team?.name ?? 'Team'}</span>
                    {part && (
                      <span className="ml-1.5" style={{ color: 'var(--text-muted)' }}>
                        ({part.display_name})
                      </span>
                    )}
                  </div>
                </div>
                <span className="font-mono text-sm font-black" style={{ color: 'var(--color-primary)' }}>
                  {bid.amount} Cr
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
