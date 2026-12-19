'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  Medal,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { PortalNavbar } from '@/components/PortalNavbar';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { PlayerIdentityCard } from '@/components/PlayerIdentityCard';
import { AnimatedCounter } from '@/components/AnimatedCounter';
import { usePortalStore } from '@/lib/portal-store';

export default function TurfPlayerPortalHomePage() {
  const { profiles, matchStats, myProfile } = usePortalStore();
  const featured = profiles.slice(0, 2);

  const totalRuns = matchStats.reduce((s, m) => s + m.runs_scored, 0);
  const totalWickets = matchStats.reduce((s, m) => s + m.wickets_taken, 0);
  const verifiedCount = matchStats.filter((m) => m.verification_status === 'verified').length;

  return (
    <div className="min-h-screen flex flex-col">
      <PortalNavbar />

      <main className="flex-1">
        <section className="relative overflow-hidden border-b" style={{ borderColor: 'var(--border-card)' }}>
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="lg:col-span-6"
              >
                <div
                  className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-bold uppercase tracking-widest"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'rgba(38, 117, 245, 0.12)',
                    color: 'var(--color-primary)',
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Sports Technology Player Platform
                </div>

                <h1 className="mt-5 font-display text-5xl font-extrabold uppercase leading-[0.94] tracking-tight sm:text-7xl">
                  YOUR GAME.{' '}
                  <span
                    className="bg-clip-text text-transparent"
                    style={{
                      backgroundImage: 'linear-gradient(90deg, #2675F5 0%, #51C8F5 100%)',
                    }}
                  >
                    YOUR IDENTITY.
                  </span>
                </h1>

                <p className="mt-4 max-w-xl text-base leading-relaxed sm:text-lg" style={{ color: 'var(--text-muted)' }}>
                  Your official digital cricket identity card, verified match statistics, and
                  performance analytics — built for turf cricketers who take their game seriously.
                </p>

                <div className="mt-8 flex flex-wrap gap-3.5">
                  <Link
                    href={myProfile ? '/player-portal/dashboard' : '/player-portal/register'}
                    className="inline-flex items-center gap-2 rounded-2xl px-6 py-4 text-sm font-black uppercase tracking-wider text-white shadow-xl transition hover:opacity-90"
                    style={{ backgroundColor: 'var(--color-primary)' }}
                  >
                    <UserPlus className="h-5 w-5" />
                    {myProfile ? 'Open My Dashboard' : 'Register as a Player'}
                  </Link>
                  <Link
                    href="/player-portal/rankings"
                    className="tech-card inline-flex items-center gap-2 rounded-2xl px-6 py-4 text-sm font-bold uppercase tracking-wider transition hover:opacity-85"
                  >
                    Explore Player Profiles <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </motion.div>

              <div className="lg:col-span-6">
                {myProfile ? (
                  <PlayerIdentityCard profile={myProfile} />
                ) : featured[0] ? (
                  <PlayerIdentityCard profile={featured[0]} />
                ) : null}
              </div>
            </div>
          </div>
        </section>

        <section className="border-b" style={{ borderColor: 'var(--border-card)' }}>
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {[
                { label: 'Registered Players', val: profiles.length, icon: Award },
                { label: 'Total Runs Tracked', val: totalRuns, icon: BarChart3 },
                { label: 'Wickets Recorded', val: totalWickets, icon: Medal },
                { label: 'Verified Match Logs', val: verifiedCount, icon: CheckCircle2 },
              ].map((s, idx) => (
                <motion.div
                  key={s.label}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: idx * 0.07 }}
                  className="tech-card rounded-2xl p-5"
                >
                  <s.icon className="h-5 w-5" style={{ color: 'var(--color-primary)' }} />
                  <div className="mt-3 font-mono text-3xl font-black">
                    <AnimatedCounter value={s.val} />
                  </div>
                  <div className="mt-1 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    {s.label}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {featured.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--color-accent)' }}>
                  Member Showcase
                </span>
                <h2 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-wide sm:text-4xl">
                  FEATURED PLAYER IDENTITIES
                </h2>
              </div>
              <Link
                href="/player-portal/rankings"
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
                style={{ color: 'var(--color-primary)' }}
              >
                View All Rankings <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {featured.map((prof) => (
                <PlayerIdentityCard key={prof.id} profile={prof} compact showShareButton={false} />
              ))}
            </div>
          </section>
        )}

        <section className="border-t" style={{ borderColor: 'var(--border-card)' }}>
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
            <h2 className="mb-8 font-display text-3xl font-extrabold uppercase tracking-wide sm:text-4xl">
              HOW IT WORKS
            </h2>
            <div className="grid gap-5 md:grid-cols-3">
              {[
                {
                  step: '01',
                  icon: UserPlus,
                  title: 'Create Your Identity',
                  desc: 'Register your portrait, role, batting/bowling styles, and receive a unique TA-XXXX Player ID.',
                },
                {
                  step: '02',
                  icon: BarChart3,
                  title: 'Track Every Match',
                  desc: 'Log runs, balls, wickets, overs, catches, run-outs, and Man of the Match awards after every game.',
                },
                {
                  step: '03',
                  icon: ShieldCheck,
                  title: 'Verified Rankings',
                  desc: 'Verified match stats automatically update your career averages, strike rate, and global tier.',
                },
              ].map((item) => (
                <div key={item.step} className="tech-card rounded-2xl p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <item.icon className="h-6 w-6" style={{ color: 'var(--color-primary)' }} />
                    <span className="font-mono text-xs font-black" style={{ color: 'var(--color-accent)' }}>
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-bold uppercase">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-6 text-center text-xs" style={{ borderColor: 'var(--border-card)', color: 'var(--text-muted)' }}>
        TURF PLAYER PORTAL • YOUR GAME. YOUR IDENTITY.
      </footer>

      <MobileBottomNav />
    </div>
  );
}
