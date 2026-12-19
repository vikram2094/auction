'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Edit3,
  Medal,
  Plus,
  UserPlus,
} from 'lucide-react';
import { PortalNavbar } from '@/components/PortalNavbar';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { PlayerIdentityCard } from '@/components/PlayerIdentityCard';
import { PerformanceChart } from '@/components/PerformanceChart';
import { AnimatedCounter } from '@/components/AnimatedCounter';
import { usePortalStore } from '@/lib/portal-store';
import { computeExtendedStats } from '@/lib/stats-helpers';

export default function PlayerDashboardPage() {
  const { myProfile, matchStats, rankings, hydrated } = usePortalStore();

  const stats = myProfile ? computeExtendedStats(myProfile.id, matchStats) : null;
  const myMatches = myProfile
    ? matchStats.filter((m) => m.player_profile_id === myProfile.id)
    : [];
  const myRank = myProfile
    ? rankings.find((r) => r.player_profile_id === myProfile.id) ?? null
    : null;

  return (
    <div className="min-h-screen flex flex-col">
      <PortalNavbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 space-y-8">
        {!hydrated ? (
          <div className="space-y-4">
            <div className="h-12 w-64 animate-pulse rounded-xl bg-white/10" />
            <div className="h-64 animate-pulse rounded-3xl bg-white/10" />
          </div>
        ) : !myProfile || !stats ? (
          <div className="tech-card rounded-3xl p-10 text-center space-y-4">
            <Award className="mx-auto h-12 w-12" style={{ color: 'var(--color-primary)' }} />
            <h1 className="font-display text-3xl font-extrabold uppercase">
              CREATE YOUR PLAYER IDENTITY
            </h1>
            <p className="mx-auto max-w-md text-sm" style={{ color: 'var(--text-muted)' }}>
              Register once to unlock your digital player card, career statistics, and rankings.
            </p>
            <Link
              href="/player-portal/register"
              className="inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-black uppercase text-white"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              <UserPlus className="h-4 w-4" /> Register Now
            </Link>
          </div>
        ) : (
          <>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--color-primary)' }}>
                  Welcome Back, {myProfile.full_name}
                </span>
                <h1 className="mt-1 font-display text-4xl font-extrabold uppercase tracking-wide">
                  PLAYER DASHBOARD
                </h1>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Link
                  href="/player-portal/profile"
                  className="tech-card inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold uppercase"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit Profile
                </Link>
                <Link
                  href="/player-portal/performance"
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-black uppercase text-white"
                  style={{ backgroundColor: 'var(--color-primary)' }}
                >
                  <Plus className="h-3.5 w-3.5" /> Log Match Stats
                </Link>
              </div>
            </motion.div>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <PlayerIdentityCard profile={myProfile} />
              </div>

              <div className="tech-card flex flex-col justify-between rounded-3xl p-6 lg:col-span-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--color-primary)' }}>
                    <Medal className="h-4 w-4" /> Player Ranking
                  </div>
                  <div className="mt-4 flex items-baseline gap-3">
                    <span className="font-mono text-5xl font-black" style={{ color: 'var(--color-primary)' }}>
                      #{myRank?.rank_position ?? '—'}
                    </span>
                    <span
                      className="rounded-lg px-2.5 py-1 text-xs font-bold uppercase"
                      style={{ backgroundColor: 'rgba(81, 200, 245, 0.16)', color: 'var(--color-accent)' }}
                    >
                      {myRank?.tier ?? 'Challenger'}
                    </span>
                  </div>
                  <p className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                    Ranking Points: <strong className="font-mono">{myRank?.ranking_points ?? 0}</strong>
                  </p>
                </div>

                <div className="mt-6 space-y-2 border-t pt-4" style={{ borderColor: 'var(--border-card)' }}>
                  <div className="flex justify-between text-xs">
                    <span style={{ color: 'var(--text-muted)' }}>My Auction Base Price</span>
                    <span
                      className="font-mono font-bold"
                      style={{
                        color: myProfile.auction_base_price ? 'var(--color-accent)' : '#F87171',
                      }}
                    >
                      {myProfile.auction_base_price ? `₹${myProfile.auction_base_price}` : 'Not Set'}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span style={{ color: 'var(--text-muted)' }}>Verified Matches</span>
                    <span className="font-mono font-bold" style={{ color: 'var(--color-primary)' }}>
                      {stats.verifiedMatches}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span style={{ color: 'var(--text-muted)' }}>Pending Verification</span>
                    <span className="font-mono font-bold" style={{ color: 'var(--color-accent)' }}>
                      {stats.pendingMatches}
                    </span>
                  </div>
                  <Link
                    href="/player-portal/rankings"
                    className="mt-2 block w-full rounded-xl border py-2 text-center text-xs font-bold uppercase transition hover:opacity-80"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--color-primary)' }}
                  >
                    View Leaderboard
                  </Link>
                </div>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              <div className="tech-card rounded-2xl p-5">
                <h2 className="mb-3 font-display text-xl font-bold uppercase" style={{ color: 'var(--color-primary)' }}>
                  BATTING PERFORMANCE
                </h2>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div><span style={{ color: 'var(--text-muted)' }}>Matches:</span> <strong className="font-mono text-base"><AnimatedCounter value={stats.matches} /></strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Runs:</span> <strong className="font-mono text-base"><AnimatedCounter value={stats.runs} /></strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Balls:</span> <strong className="font-mono text-base">{stats.ballsFaced}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Strike Rate:</span> <strong className="font-mono text-base">{stats.strikeRate}</strong></div>
                  <div className="col-span-2"><span style={{ color: 'var(--text-muted)' }}>Highest Score:</span> <strong className="font-mono text-base" style={{ color: 'var(--color-accent)' }}>{stats.highestScore}</strong></div>
                </div>
              </div>

              <div className="tech-card rounded-2xl p-5">
                <h2 className="mb-3 font-display text-xl font-bold uppercase" style={{ color: 'var(--color-accent)' }}>
                  BOWLING PERFORMANCE
                </h2>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div><span style={{ color: 'var(--text-muted)' }}>Overs:</span> <strong className="font-mono text-base">{stats.overs}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Wickets:</span> <strong className="font-mono text-base"><AnimatedCounter value={stats.wickets} /></strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Conceded:</span> <strong className="font-mono text-base">{stats.runsConceded}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Economy:</span> <strong className="font-mono text-base">{stats.economyRate}</strong></div>
                  <div className="col-span-2"><span style={{ color: 'var(--text-muted)' }}>Best Figures:</span> <strong className="font-mono text-base" style={{ color: 'var(--color-primary)' }}>{stats.bestBowling}</strong></div>
                </div>
              </div>

              <div className="tech-card rounded-2xl p-5">
                <h2 className="mb-3 font-display text-xl font-bold uppercase" style={{ color: 'var(--color-primary)' }}>
                  FIELDING &amp; AWARDS
                </h2>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div><span style={{ color: 'var(--text-muted)' }}>Catches:</span> <strong className="font-mono text-base"><AnimatedCounter value={stats.catches} /></strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Run-outs:</span> <strong className="font-mono text-base"><AnimatedCounter value={stats.runOuts} /></strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Stumpings:</span> <strong className="font-mono text-base">{stats.stumpings}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>MoM Awards:</span> <strong className="font-mono text-base" style={{ color: 'var(--color-accent)' }}>{stats.momAwards}</strong></div>
                </div>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <PerformanceChart matches={myMatches} />
              </div>

              <div className="tech-card rounded-2xl p-5 lg:col-span-5">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4" style={{ color: 'var(--color-primary)' }} />
                    <h3 className="font-display text-xl font-bold uppercase">RECENT MATCHES</h3>
                  </div>
                  <Link href="/player-portal/performance" className="text-xs font-bold" style={{ color: 'var(--color-primary)' }}>
                    All Matches →
                  </Link>
                </div>

                {myMatches.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    No matches recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {myMatches.slice(0, 4).map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between rounded-xl border p-3 text-xs"
                        style={{ borderColor: 'var(--border-card)' }}
                      >
                        <div>
                          <div className="font-semibold">{m.match_name}</div>
                          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {m.match_date} • {m.runs_scored}({m.balls_faced}) • {m.wickets_taken}w
                          </div>
                        </div>
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                          style={{
                            color: m.verification_status === 'verified' ? 'var(--color-primary)' : 'var(--color-accent)',
                          }}
                        >
                          {m.verification_status === 'verified' ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <Clock className="h-3 w-3" />
                          )}
                          {m.verification_status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>

      <MobileBottomNav />
    </div>
  );
}
