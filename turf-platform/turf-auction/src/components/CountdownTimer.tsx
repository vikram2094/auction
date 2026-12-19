'use client';

import React, { useEffect, useState } from 'react';
import { Clock, Pause } from 'lucide-react';

export function CountdownTimer({
  roundEndsAt,
  totalSeconds,
  isPaused,
  pausedRemainingMs,
  onExpire,
}: {
  roundEndsAt: string | null;
  totalSeconds: number;
  isPaused: boolean;
  pausedRemainingMs: number | null;
  onExpire?: () => void;
}) {
  const [tickedMs, setTickedMs] = useState<number>(totalSeconds * 1000);
  const expiredRef = React.useRef(false);

  useEffect(() => {
    expiredRef.current = false;
  }, [roundEndsAt]);

  useEffect(() => {
    if (isPaused || !roundEndsAt) return;

    const tick = () => {
      const diff = Math.max(0, new Date(roundEndsAt).getTime() - Date.now());
      setTickedMs(diff);
      if (diff === 0 && !expiredRef.current) {
        expiredRef.current = true;
        onExpire?.();
      }
    };

    const initId = setTimeout(tick, 0);
    const id = setInterval(tick, 100);
    return () => {
      clearTimeout(initId);
      clearInterval(id);
    };
  }, [roundEndsAt, isPaused, onExpire]);

  const remainingMs = isPaused
    ? pausedRemainingMs ?? totalSeconds * 1000
    : !roundEndsAt
      ? totalSeconds * 1000
      : tickedMs;

  const secs = Math.ceil(remainingMs / 1000);
  const pct = Math.min(100, Math.max(0, (remainingMs / (totalSeconds * 1000)) * 100));
  const isUrgent = !isPaused && secs <= 3 && secs > 0;

  return (
    <div
      className={`broadcast-card flex items-center justify-between gap-4 rounded-2xl p-4 transition ${
        isUrgent ? 'border-red-500/60 bg-red-500/10 animate-pulse' : ''
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          className="flex h-11 w-11 items-center justify-center rounded-xl"
          style={{
            backgroundColor: isUrgent ? 'rgba(239, 68, 68, 0.2)' : 'rgba(38, 117, 245, 0.16)',
            color: isUrgent ? '#F87171' : 'var(--color-primary)',
          }}
        >
          {isPaused ? <Pause className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
            {isPaused ? 'Auction Paused' : 'Gavel Countdown'}
          </div>
          <div className="mt-1.5 h-2 w-32 overflow-hidden rounded-full bg-slate-500/20 sm:w-44">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${pct}%`,
                backgroundColor: isUrgent ? '#EF4444' : 'var(--color-accent)',
              }}
            />
          </div>
        </div>
      </div>

      <div
        className="font-mono text-4xl font-black tabular-nums"
        style={{ color: isUrgent ? '#F87171' : 'var(--color-primary)' }}
      >
        {secs}
        <span className="ml-0.5 text-base font-bold" style={{ color: 'var(--text-muted)' }}>
          s
        </span>
      </div>
    </div>
  );
}
