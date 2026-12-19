'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Clock } from 'lucide-react';
import type { PlayerMatchStatistic } from '../../../shared/database-types';

export function PerformanceChart({ matches }: { matches: PlayerMatchStatistic[] }) {
  const ordered = [...matches]
    .sort((a, b) => new Date(a.match_date).getTime() - new Date(b.match_date).getTime())
    .slice(-8);

  if (ordered.length === 0) {
    return (
      <div className="tech-card rounded-2xl p-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
        No recorded matches yet. Submit your match stats to visualize performance trends.
      </div>
    );
  }

  const maxRuns = Math.max(30, ...ordered.map((m) => m.runs_scored));

  return (
    <div className="tech-card rounded-2xl p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-xl font-bold uppercase tracking-wide">
            PERFORMANCE OVER TIME
          </h3>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Runs scored &amp; wickets taken across recent matches
          </p>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1" style={{ color: 'var(--color-primary)' }}>
            <CheckCircle2 className="h-3.5 w-3.5" /> Verified
          </span>
          <span className="inline-flex items-center gap-1" style={{ color: 'var(--color-accent)' }}>
            <Clock className="h-3.5 w-3.5" /> Player-Submitted
          </span>
        </div>
      </div>

      <div
        className="grid h-48 items-end gap-3 pt-4"
        style={{ gridTemplateColumns: `repeat(${ordered.length}, minmax(0, 1fr))` }}
      >
        {ordered.map((m, idx) => {
          const heightPct = Math.max(8, Math.round((m.runs_scored / maxRuns) * 100));
          const isVerified = m.verification_status === 'verified';
          return (
            <div key={m.id} className="flex h-full flex-col items-center justify-end gap-1.5">
              <div className="font-mono text-[11px] font-bold">
                {m.runs_scored}r
                {m.wickets_taken > 0 && (
                  <span className="ml-1" style={{ color: 'var(--color-accent)' }}>
                    /{m.wickets_taken}w
                  </span>
                )}
              </div>
              <div className="flex h-32 w-full items-end justify-center">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${heightPct}%` }}
                  transition={{ duration: 0.55, delay: idx * 0.06, ease: 'easeOut' }}
                  className="w-full max-w-[38px] rounded-t-xl"
                  style={{
                    background: isVerified
                      ? 'linear-gradient(180deg, #2675F5 0%, rgba(38,117,245,0.35) 100%)'
                      : 'linear-gradient(180deg, #51C8F5 0%, rgba(81,200,245,0.35) 100%)',
                  }}
                  title={`${m.match_name}: ${m.runs_scored} runs, ${m.wickets_taken} wkts (${m.verification_status})`}
                />
              </div>
              <div className="w-full truncate text-center text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {m.match_date.slice(5)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
