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
    <div className="broadcast-card rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
          Bidding Console
        </span>
        <span className="font-mono text-xs font-bold" style={{ color: 'var(--color-accent)' }}>
          Purse: {teamRemainingBudget} Cr
        </span>
      </div>

      {disabled && disabledReason && (
        <div
          className="rounded-xl border px-3 py-2 text-xs font-medium"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'rgba(38, 117, 245, 0.10)',
            color: 'var(--color-primary)',
          }}
        >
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
              className="flex items-center justify-center gap-1.5 rounded-xl px-3 py-3 font-mono text-sm font-black transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              style={
                inc === 50
                  ? { backgroundColor: 'var(--color-accent)', color: '#080F20' }
                  : { backgroundColor: 'var(--color-primary)', color: '#FFFFFF' }
              }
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
            className="flex items-center justify-center gap-1.5 rounded-xl border px-3 py-3 text-sm font-bold transition disabled:opacity-40"
            style={{
              borderColor: 'var(--border-card)',
              backgroundColor: passed ? 'var(--bg-elevated)' : 'transparent',
            }}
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
          className="flex-1 rounded-xl border px-3 py-2 font-mono text-sm focus:outline-none disabled:opacity-40"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-card)',
            color: 'var(--text-primary)',
          }}
        />
        <button
          type="submit"
          disabled={disabled || !customAmount}
          className="rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition disabled:opacity-40"
          style={{ backgroundColor: 'var(--color-primary)' }}
        >
          Bid
        </button>
      </form>
    </div>
  );
}
