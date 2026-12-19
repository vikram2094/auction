'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Settings2, Shield, Sparkles, Timer, Users } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useAuctionStore } from '@/lib/store';
import { TEAM_PALETTE } from '@/lib/demo-data';
import type {
  BiddingMode,
  EveryoneAssignmentRule,
  RatingMethod,
  SelectionOrder,
} from '@/types/auction';

export default function CreateAuctionPage() {
  const router = useRouter();
  const { createAuction, user } = useAuctionStore();

  const [matchName, setMatchName] = useState('');
  const [hostName, setHostName] = useState(user?.display_name || 'Host');
  const [playerCount, setPlayerCount] = useState(12);
  const [teamCount, setTeamCount] = useState(3);
  const [teamNames, setTeamNames] = useState<string[]>(TEAM_PALETTE.map((t) => t.name));
  const [startingBudget, setStartingBudget] = useState(1000);
  const [bidIncrement, setBidIncrement] = useState(10);
  const [timerSeconds, setTimerSeconds] = useState(12);
  const [selectionOrder, setSelectionOrder] = useState<SelectionOrder>('rating_desc');
  const [ratingMethod, setRatingMethod] = useState<RatingMethod>('host');
  const [selfRatingEnabled, setSelfRatingEnabled] = useState(true);
  const [resetTimerOnBid, setResetTimerOnBid] = useState(true);
  const [minSquadSize, setMinSquadSize] = useState(3);
  const [maxSquadSize, setMaxSquadSize] = useState(6);
  const [biddingMode, setBiddingMode] = useState<BiddingMode>('captain');
  const [everyoneRule, setEveryoneRule] = useState<EveryoneAssignmentRule>('highest_bidder_team');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleTeamNameChange = (idx: number, val: string) => {
    setTeamNames((prev) => {
      const next = [...prev];
      next[idx] = val;
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!matchName.trim()) {
      setError('Please enter a match name.');
      return;
    }
    if (minSquadSize > maxSquadSize) {
      setError('Minimum squad size cannot exceed maximum squad size.');
      return;
    }

    setSubmitting(true);
    const res = await createAuction({
      match_name: matchName,
      host_name: hostName,
      player_count: playerCount,
      team_count: teamCount,
      team_names: teamNames.slice(0, teamCount),
      starting_budget: startingBudget,
      base_price: 0,
      bid_increment: bidIncrement,
      timer_seconds: timerSeconds,
      selection_order: selectionOrder,
      rating_method: ratingMethod,
      self_rating_enabled: selfRatingEnabled,
      reset_timer_on_bid: resetTimerOnBid,
      min_squad_size: minSquadSize,
      max_squad_size: maxSquadSize,
      bidding_mode: biddingMode,
      everyone_assignment_rule: everyoneRule,
      include_sample_players: false,
    });
    setSubmitting(false);

    if (!res.ok || !res.roomCode) {
      setError(res.error || 'Failed to create auction.');
      return;
    }
    router.push(`/auction/${res.roomCode}/captains`);
  };

  const inputStyle = {
    backgroundColor: 'var(--bg-elevated)',
    borderColor: 'var(--border-card)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8">
          <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--color-primary)' }}>
            Host Setup
          </span>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase tracking-wide">
            CREATE TURF AUCTION
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Configure teams, purse, timer, and bidding rules. Generates an instant room code &amp; QR.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="broadcast-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--color-primary)' }}>
              <Sparkles className="h-4 w-4" /> Match Details
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Match Name
                </label>
                <input type="text" required value={matchName} onChange={(e) => setMatchName(e.target.value)} placeholder="e.g. Saturday Turf Cup" style={inputStyle} className="w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Host Display Name
                </label>
                <input type="text" required value={hostName} onChange={(e) => setHostName(e.target.value)} style={inputStyle} className="w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none" />
              </div>
            </div>
          </div>

          <div className="broadcast-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--color-accent)' }}>
              <Shield className="h-4 w-4" /> Teams &amp; Squad Limits
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Teams (2–6)</label>
                <select value={teamCount} onChange={(e) => setTeamCount(Number(e.target.value))} style={inputStyle} className="w-full rounded-xl border px-3 py-2.5 text-sm focus:outline-none">
                  {[2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>{n} Teams</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Target Players</label>
                <input type="number" min={2} max={100} value={playerCount} onChange={(e) => setPlayerCount(Number(e.target.value))} style={inputStyle} className="w-full rounded-xl border px-3.5 py-2.5 font-mono text-sm focus:outline-none" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Min Squad</label>
                <input type="number" min={1} max={15} value={minSquadSize} onChange={(e) => setMinSquadSize(Number(e.target.value))} style={inputStyle} className="w-full rounded-xl border px-3.5 py-2.5 font-mono text-sm focus:outline-none" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Max Squad</label>
                <input type="number" min={1} max={20} value={maxSquadSize} onChange={(e) => setMaxSquadSize(Number(e.target.value))} style={inputStyle} className="w-full rounded-xl border px-3.5 py-2.5 font-mono text-sm focus:outline-none" />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {Array.from({ length: teamCount }).map((_, idx) => (
                <div key={idx}>
                  <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: TEAM_PALETTE[idx % TEAM_PALETTE.length].color }} />
                    Team {idx + 1} Name
                  </label>
                  <input type="text" required value={teamNames[idx] ?? ''} onChange={(e) => handleTeamNameChange(idx, e.target.value)} style={inputStyle} className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none" />
                </div>
              ))}
            </div>
          </div>

          <div className="broadcast-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--color-primary)' }}>
              <Timer className="h-4 w-4" /> Economy &amp; Timer
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Team Budget</label>
                <input type="number" min={100} step={50} value={startingBudget} onChange={(e) => setStartingBudget(Number(e.target.value))} style={inputStyle} className="w-full rounded-xl border px-3.5 py-2.5 font-mono text-sm focus:outline-none" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Min Increment</label>
                <input type="number" min={5} step={5} value={bidIncrement} onChange={(e) => setBidIncrement(Number(e.target.value))} style={inputStyle} className="w-full rounded-xl border px-3.5 py-2.5 font-mono text-sm focus:outline-none" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Timer (5–20s)</label>
                <input type="number" min={5} max={20} value={timerSeconds} onChange={(e) => setTimerSeconds(Math.min(20, Math.max(5, Number(e.target.value))))} style={inputStyle} className="w-full rounded-xl border px-3.5 py-2.5 font-mono text-sm focus:outline-none" />
              </div>
            </div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Individual player base prices are assigned on the next screen after selecting players from Player Portal.
            </p>

            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium">
              <input type="checkbox" checked={resetTimerOnBid} onChange={(e) => setResetTimerOnBid(e.target.checked)} className="h-4 w-4 accent-[#2675F5]" />
              Reset countdown timer whenever a new valid bid is placed
            </label>
          </div>

          <div className="broadcast-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--color-accent)' }}>
              <Settings2 className="h-4 w-4" /> Auction Mode &amp; Ratings
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              {[
                { id: 'captain' as const, title: 'Mode 1: Captain Auction', desc: 'Only designated team captains can bid.' },
                { id: 'everyone' as const, title: 'Mode 2: Everyone Bids', desc: 'Every participant can bid in real time.' },
                { id: 'auto' as const, title: 'Mode 3: Auto Selection', desc: 'Balanced teams generated automatically.' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setBiddingMode(m.id)}
                  className="rounded-xl border p-3.5 text-left transition"
                  style={{
                    borderColor: biddingMode === m.id ? 'var(--color-primary)' : 'var(--border-card)',
                    backgroundColor: biddingMode === m.id ? 'rgba(38, 117, 245, 0.14)' : 'var(--bg-elevated)',
                  }}
                >
                  <div className="font-display text-lg font-bold">{m.title}</div>
                  <div className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>{m.desc}</div>
                </button>
              ))}
            </div>

            {biddingMode === 'everyone' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Everyone-Bids Team Assignment Rule
                </label>
                <select value={everyoneRule} onChange={(e) => setEveryoneRule(e.target.value as EveryoneAssignmentRule)} style={inputStyle} className="w-full rounded-xl border px-3 py-2.5 text-sm">
                  <option value="highest_bidder_team">Assign to Highest Bidder&apos;s Selected Team</option>
                  <option value="balanced_auto">Auto-balance into lowest-count team</option>
                  <option value="host_assigns">Host assigns after sale</option>
                </select>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Player Selection Order
                </label>
                <select value={selectionOrder} onChange={(e) => setSelectionOrder(e.target.value as SelectionOrder)} style={inputStyle} className="w-full rounded-xl border px-3 py-2.5 text-sm">
                  <option value="rating_desc">Highest Rated First</option>
                  <option value="rating_asc">Lowest Rated First</option>
                  <option value="random">Randomized Order</option>
                  <option value="sequential">Registration Order</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Player Rating Method
                </label>
                <select value={ratingMethod} onChange={(e) => setRatingMethod(e.target.value as RatingMethod)} style={inputStyle} className="w-full rounded-xl border px-3 py-2.5 text-sm">
                  <option value="host">Host Assigns Ratings</option>
                  <option value="self">Players Self-Rate</option>
                  <option value="disabled">Ratings Disabled (Optional)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium">
                <input type="checkbox" checked={selfRatingEnabled} onChange={(e) => setSelfRatingEnabled(e.target.checked)} className="h-4 w-4 accent-[#2675F5]" />
                Allow participants to edit their own rating before auction starts
              </label>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Only players registered in Player Portal can be imported into this auction room.
              </p>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base font-black uppercase tracking-wider text-white shadow-xl transition hover:opacity-90 disabled:opacity-50"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            <Users className="h-5 w-5" />
            {submitting ? 'Creating Room...' : 'Create Auction Room'}
            <ArrowRight className="h-5 w-5" />
          </button>
        </form>
      </main>
    </div>
  );
}
