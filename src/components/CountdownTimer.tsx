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
    if (isPaused || !roundEndsAt) {
      return;
    }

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
      className={`flex items-center justify-between gap-4 rounded-2xl border p-4 transition ${
        isPaused
          ? 'border-amber-500/40 bg-amber-500/10'
          : isUrgent
            ? 'border-red-500/60 bg-red-500/15 animate-pulse'
            : 'border-white/10 bg-[#0d1117]'
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${
            isPaused
              ? 'bg-amber-500/20 text-amber-300'
              : isUrgent
                ? 'bg-red-500/25 text-red-300'
                : 'bg-emerald-500/15 text-emerald-400'
          }`}
        >
          {isPaused ? <Pause className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
            {isPaused ? 'Auction Paused' : 'Gavel Countdown'}
          </div>
          <div className="h-2 w-32 overflow-hidden rounded-full bg-white/10 sm:w-44 mt-1.5">
            <div
              className={`h-full transition-all duration-100 ${
                isPaused ? 'bg-amber-400' : isUrgent ? 'bg-red-500' : 'bg-emerald-400'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      <div
        className={`font-mono text-4xl font-black tabular-nums ${
          isPaused ? 'text-amber-300' : isUrgent ? 'text-red-400' : 'text-white'
        }`}
      >
        {secs}
        <span className="ml-0.5 text-base font-bold text-slate-400">s</span>
      </div>
    </div>
  );
}

