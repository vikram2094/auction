'use client';

import React, { useState } from 'react';
import { Gavel, SkipForward } from 'lucide-react';

export function BidButton({
  currentBid,
  basePrice,
  minIncrement,
  teamRemainingBudget,
  disabled,
  disabledReason,
  onBid,
  onPass,
}: {
  currentBid: number;
  basePrice: number;
  minIncrement: number;
  teamRemainingBudget: number;
  disabled: boolean;
  disabledReason?: string;
  onBid: (amount: number) => Promise<void> | void;
  onPass?: () => void;
}) {
  const [customAmount, setCustomAmount] = useState('');
  const [passed, setPassed] = useState(false);

  const effectiveBase = currentBid === 0 ? basePrice : currentBid;
  const quickIncrements = currentBid === 0 ? [0, 10, 20, 50] : [10, 20, 50];

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(customAmount, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    onBid(parsed);
    setCustomAmount('');
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0d1117] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
          Bidding Console
        </span>
        <span className="font-mono text-xs text-emerald-400">
          Purse: {teamRemainingBudget} Cr
        </span>
      </div>

      {disabled && disabledReason && (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-200">
          {disabledReason}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {quickIncrements.map((inc) => {
          const target = currentBid === 0 ? effectiveBase + inc : currentBid + Math.max(inc, minIncrement);
          const canAfford = target <= teamRemainingBudget;
          const label = inc === 0 ? `Base (${target})` : `+${inc} (${target})`;
          return (
            <button
              key={inc}
              type="button"
              disabled={disabled || !canAfford}
              onClick={() => {
                setPassed(false);
                onBid(target);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-3 font-mono text-sm font-black transition active:scale-95 ${
                disabled || !canAfford
                  ? 'cursor-not-allowed border border-white/5 bg-white/5 text-slate-500'
                  : inc === 50
                    ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400'
                    : 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400'
              }`}
            >
              <Gavel className="h-4 w-4" />
              {label}
            </button>
          );
        })}

        {onPass && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setPassed(true);
              onPass();
            }}
            className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-3 text-sm font-bold transition ${
              passed
                ? 'border-slate-500/50 bg-slate-800 text-slate-300'
                : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
            } disabled:opacity-40`}
          >
            <SkipForward className="h-4 w-4" />
            {passed ? 'Passed' : 'Pass'}
          </button>
        )}
      </div>

      <form onSubmit={handleCustomSubmit} className="flex gap-2">
        <input
          type="number"
          min={currentBid === 0 ? basePrice : currentBid + minIncrement}
          max={teamRemainingBudget}
          step={5}
          value={customAmount}
          onChange={(e) => setCustomAmount(e.target.value)}
          placeholder={`Custom bid (min ${currentBid === 0 ? basePrice : currentBid + minIncrement})`}
          disabled={disabled}
          className="flex-1 rounded-xl border border-white/10 bg-[#141922] px-3 py-2 font-mono text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none disabled:opacity-40"
        />
        <button
          type="submit"
          disabled={disabled || !customAmount}
          className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2 text-xs font-bold uppercase tracking-wider text-amber-300 transition hover:bg-amber-500/25 disabled:opacity-40"
        >
          Bid
        </button>
      </form>
    </div>
  );
}

