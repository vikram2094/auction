'use client';

import React, { useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  StopCircle,
  Undo2,
  XCircle,
} from 'lucide-react';
import type { AuctionStatus } from '@/types/auction';

export function HostControls({
  status,
  unsoldCount,
  hasSales,
  tvMode,
  availablePlayers,
  onToggleTvMode,
  onStart,
  onPause,
  onResume,
  onSkip,
  onChangePlayer,
  onMarkUnsold,
  onReauctionUnsold,
  onUndoLastSale,
  onEndAuction,
}: {
  status: AuctionStatus;
  unsoldCount: number;
  hasSales: boolean;
  tvMode: boolean;
  availablePlayers?: Array<{ auctionPlayerId: string; name: string }>;
  onToggleTvMode: () => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onSkip: () => void;
  onChangePlayer?: (auctionPlayerId: string) => void;
  onMarkUnsold: () => void;
  onReauctionUnsold: () => void;
  onUndoLastSale: () => void;
  onEndAuction: () => void;
}) {
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [confirmUndo, setConfirmUndo] = useState(false);

  return (
    <div className="broadcast-card rounded-2xl p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--color-accent)' }} />
          <h3 className="font-display text-lg font-bold tracking-wide">HOST CONTROLS</h3>
        </div>
        <button
          type="button"
          onClick={onToggleTvMode}
          className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition hover:opacity-80"
          style={{ borderColor: 'var(--border-card)', backgroundColor: 'var(--bg-elevated)' }}
        >
          {tvMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          {tvMode ? 'Exit Shared Screen' : 'Shared Screen / TV Mode'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {status === 'lobby' && (
          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition hover:opacity-90"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            <Play className="h-4 w-4" /> Start Auction
          </button>
        )}

        {status === 'live' && (
          <button
            type="button"
            onClick={onPause}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-[#080F20] transition hover:opacity-90"
            style={{ backgroundColor: 'var(--color-accent)' }}
          >
            <Pause className="h-4 w-4" /> Pause
          </button>
        )}

        {status === 'paused' && (
          <button
            type="button"
            onClick={onResume}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white transition hover:opacity-90"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            <Play className="h-4 w-4" /> Resume
          </button>
        )}

        {(status === 'live' || status === 'paused') && (
          <>
            <button
              type="button"
              onClick={onSkip}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition hover:opacity-80"
              style={{ borderColor: 'var(--border-card)', backgroundColor: 'var(--bg-elevated)' }}
            >
              <SkipForward className="h-4 w-4" /> Skip Player
            </button>

            <button
              type="button"
              onClick={onMarkUnsold}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-400 transition hover:bg-red-500/20"
            >
              <XCircle className="h-4 w-4" /> Mark Unsold
            </button>
          </>
        )}

        {unsoldCount > 0 && status !== 'completed' && (
          <button
            type="button"
            onClick={onReauctionUnsold}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'rgba(38, 117, 245, 0.12)',
              color: 'var(--color-primary)',
            }}
          >
            <RotateCcw className="h-4 w-4" /> Re-auction Unsold ({unsoldCount})
          </button>
        )}

        {hasSales && (
          <button
            type="button"
            onClick={() => setConfirmUndo(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'rgba(81, 200, 245, 0.12)',
              color: 'var(--color-accent)',
            }}
          >
            <Undo2 className="h-4 w-4" /> Undo Last Sale
          </button>
        )}

        {status !== 'completed' && (
          <button
            type="button"
            onClick={() => setConfirmEnd(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs font-bold text-red-400 transition hover:bg-red-500/25"
          >
            <StopCircle className="h-4 w-4" /> End Auction
          </button>
        )}

        {onChangePlayer && availablePlayers && availablePlayers.length > 0 && status !== 'completed' && (
          <select
            value=""
            onChange={(e) => {
              if (e.target.value) onChangePlayer(e.target.value);
            }}
            className="rounded-xl border px-3 py-2 text-xs font-bold focus:outline-none"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-card)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="">Change Current Player...</option>
            {availablePlayers.map((p) => (
              <option key={p.auctionPlayerId} value={p.auctionPlayerId}>
                {p.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {confirmUndo && (
        <div
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'rgba(38, 117, 245, 0.10)' }}
        >
          <span>Undo the most recent completed sale, refund team budget, and log an audit record?</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmUndo(false)}
              className="rounded-lg border px-3 py-1 font-bold"
              style={{ borderColor: 'var(--border-card)' }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmUndo(false);
                onUndoLastSale();
              }}
              className="rounded-lg px-3 py-1 font-bold text-white"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              Confirm Undo
            </button>
          </div>
        </div>
      )}

      {confirmEnd && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
          <span>End the auction now and proceed to final team results?</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmEnd(false)}
              className="rounded-lg bg-white/10 px-3 py-1 font-bold text-white"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmEnd(false);
                onEndAuction();
              }}
              className="rounded-lg bg-red-500 px-3 py-1 font-bold text-white"
            >
              End Auction
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
