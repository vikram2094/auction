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
  onToggleTvMode,
  onStart,
  onPause,
  onResume,
  onSkip,
  onMarkUnsold,
  onReauctionUnsold,
  onUndoLastSale,
  onEndAuction,
}: {
  status: AuctionStatus;
  unsoldCount: number;
  hasSales: boolean;
  tvMode: boolean;
  onToggleTvMode: () => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onSkip: () => void;
  onMarkUnsold: () => void;
  onReauctionUnsold: () => void;
  onUndoLastSale: () => void;
  onEndAuction: () => void;
}) {
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [confirmUndo, setConfirmUndo] = useState(false);

  return (
    <div className="rounded-2xl border border-amber-500/25 bg-[#0d1117] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-amber-400" />
          <h3 className="font-display text-lg font-bold tracking-wide text-white">HOST CONTROLS</h3>
        </div>
        <button
          type="button"
          onClick={onToggleTvMode}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200 transition hover:bg-white/10"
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
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
          >
            <Play className="h-4 w-4" /> Start Auction
          </button>
        )}

        {status === 'live' && (
          <button
            type="button"
            onClick={onPause}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
          >
            <Pause className="h-4 w-4" /> Pause
          </button>
        )}

        {status === 'paused' && (
          <button
            type="button"
            onClick={onResume}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
          >
            <Play className="h-4 w-4" /> Resume
          </button>
        )}

        {(status === 'live' || status === 'paused') && (
          <>
            <button
              type="button"
              onClick={onSkip}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-slate-200 transition hover:bg-white/10"
            >
              <SkipForward className="h-4 w-4" /> Skip Player
            </button>

            <button
              type="button"
              onClick={onMarkUnsold}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-300 transition hover:bg-red-500/20"
            >
              <XCircle className="h-4 w-4" /> Mark Unsold
            </button>
          </>
        )}

        {unsoldCount > 0 && status !== 'completed' && (
          <button
            type="button"
            onClick={onReauctionUnsold}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs font-bold text-sky-300 transition hover:bg-sky-500/20"
          >
            <RotateCcw className="h-4 w-4" /> Re-auction Unsold ({unsoldCount})
          </button>
        )}

        {hasSales && (
          <button
            type="button"
            onClick={() => setConfirmUndo(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-500/20"
          >
            <Undo2 className="h-4 w-4" /> Undo Last Sale
          </button>
        )}

        {status !== 'completed' && (
          <button
            type="button"
            onClick={() => setConfirmEnd(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs font-bold text-red-300 transition hover:bg-red-500/25"
          >
            <StopCircle className="h-4 w-4" /> End Auction
          </button>
        )}
      </div>

      {/* Confirmation Dialogs */}
      {confirmUndo && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-100">
          <span>Undo the most recent completed sale, refund team budget, and log an audit record?</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmUndo(false)}
              className="rounded-lg bg-white/10 px-3 py-1 font-bold text-white"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmUndo(false);
                onUndoLastSale();
              }}
              className="rounded-lg bg-amber-500 px-3 py-1 font-bold text-slate-950"
            >
              Confirm Undo
            </button>
          </div>
        </div>
      )}

      {confirmEnd && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-100">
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

