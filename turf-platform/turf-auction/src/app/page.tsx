'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Gavel,
  PlusCircle,
  QrCode,
  Radio,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';

export default function LandingPage() {
  const router = useRouter();
  const [quickCode, setQuickCode] = useState('');

  const handleQuickJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const code = quickCode.trim().toUpperCase();
    if (!code) return;
    router.push(`/join/${code}`);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden border-b" style={{ borderColor: 'var(--border-card)' }}>
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div
                  className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-bold uppercase tracking-widest"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'rgba(38, 117, 245, 0.12)',
                    color: 'var(--color-primary)',
                  }}
                >
                  <Radio className="h-3.5 w-3.5 animate-pulse" />
                  3–5 Minute Turf Team Selection
                </div>

                <h1 className="mt-5 font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-tight sm:text-7xl">
                  IPL-STYLE LIVE{' '}
                  <span
                    className="bg-clip-text text-transparent"
                    style={{
                      backgroundImage: 'linear-gradient(90deg, #2675F5 0%, #51C8F5 100%)',
                    }}
                  >
                    TURF CRICKET
                  </span>{' '}
                  AUCTION
                </h1>

                <p className="mt-4 max-w-2xl text-base sm:text-lg" style={{ color: 'var(--text-muted)' }}>
                  Stop wasting 25 minutes arguing over teams before every match. Create a private room,
                  import registered players from Player Portal, bid live from captain mobiles, and lock
                  balanced squads in under 5 minutes.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <Link
                    href="/create"
                    className="inline-flex items-center gap-2.5 rounded-2xl px-6 py-4 text-sm font-black uppercase tracking-wider text-white shadow-xl transition hover:opacity-90"
                    style={{ backgroundColor: 'var(--color-primary)' }}
                  >
                    <PlusCircle className="h-5 w-5" />
                    Create Auction
                  </Link>
                  <Link
                    href="/join"
                    className="broadcast-card inline-flex items-center gap-2.5 rounded-2xl px-6 py-4 text-sm font-black uppercase tracking-wider transition hover:opacity-85"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--color-primary)' }}
                  >
                    <QrCode className="h-5 w-5" />
                    Join Auction
                  </Link>
                  <Link
                    href="/player-portal"
                    className="broadcast-card inline-flex items-center gap-2.5 rounded-2xl px-6 py-4 text-sm font-black uppercase tracking-wider transition hover:opacity-85"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--color-accent)' }}
                  >
                    <Users className="h-5 w-5" />
                    Player Portal
                  </Link>
                </div>

                <form onSubmit={handleQuickJoin} className="mt-6 flex max-w-md gap-2">
                  <input
                    type="text"
                    value={quickCode}
                    onChange={(e) => setQuickCode(e.target.value.toUpperCase())}
                    placeholder="Enter Room Code"
                    maxLength={8}
                    className="flex-1 rounded-xl border px-4 py-3 font-mono text-sm font-bold uppercase tracking-widest focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-card)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl px-4 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:opacity-90"
                    style={{ backgroundColor: 'var(--color-primary)' }}
                  >
                    Go <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              </div>

              {/* Clean Empty State / Start CTA Card */}
              <div className="lg:col-span-5">
                <div className="broadcast-stage relative rounded-3xl p-8 text-center text-[#F4F7FC] shadow-2xl">
                  <div
                    className="absolute inset-x-0 top-0 h-1.5 rounded-t-3xl"
                    style={{ background: 'linear-gradient(90deg, #2675F5 0%, #51C8F5 100%)' }}
                  />
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#2675F5]/20 text-[#51C8F5] ring-1 ring-[#3985FF]/40">
                    <Gavel className="h-8 w-8" />
                  </div>
                  <h2 className="mt-5 font-display text-3xl font-extrabold uppercase tracking-wide text-white">
                    READY FOR MATCH DAY
                  </h2>
                  <p className="mt-2 text-sm text-[#9DB0CE]">
                    Create your turf auction room, share the QR code with captains, and import registered
                    players directly from Player Portal.
                  </p>
                  <div className="mt-6 flex flex-col gap-2.5">
                    <Link
                      href="/create"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2675F5] py-3.5 text-xs font-black uppercase tracking-wider text-white transition hover:bg-[#3985FF]"
                    >
                      <PlusCircle className="h-4 w-4" />
                      Create Auction Room
                    </Link>
                    <Link
                      href="/join"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-white/10"
                    >
                      <QrCode className="h-4 w-4" />
                      Join With Room Code
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="mb-8">
            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--color-accent)' }}>
              Built For Turf Nights
            </span>
            <h2 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-wide sm:text-4xl">
              HOW TURF AUCTION WORKS
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: '01',
                icon: Sparkles,
                title: 'Configure Match',
                desc: 'Set teams, virtual purse, base price, timer (5–20s), and bidding mode in 30 seconds.',
              },
              {
                step: '02',
                icon: QrCode,
                title: 'Captains Scan QR',
                desc: 'Share the unique QR code so captains register their teams directly from their phones.',
              },
              {
                step: '03',
                icon: Gavel,
                title: 'Live IPL Bidding',
                desc: '+10, +20, +50 quick bids with atomic budget validation, countdowns, and SOLD animations.',
              },
              {
                step: '04',
                icon: Trophy,
                title: 'Share & Play',
                desc: 'Compare team ratings, inspect squad balance, and download the final squads as a PNG image.',
              },
            ].map((item) => (
              <div key={item.step} className="broadcast-card rounded-2xl p-5">
                <div className="mb-3 flex items-center justify-between">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl"
                    style={{ backgroundColor: 'rgba(38, 117, 245, 0.14)', color: 'var(--color-primary)' }}
                  >
                    <item.icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs font-black" style={{ color: 'var(--color-accent)' }}>
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold uppercase tracking-wide">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              {
                icon: ShieldCheck,
                title: 'Mode 1: Captain Auction',
                desc: 'Only designated team captains bid and build squads for their respective teams.',
              },
              {
                icon: Users,
                title: 'Mode 2: Everyone Bids',
                desc: 'Every friend can place bids with host-configured squad assignment rules.',
              },
              {
                icon: Zap,
                title: 'Mode 3: Auto Team Selection',
                desc: 'Instant rating-balanced randomized draft when you have zero time to spare.',
              },
            ].map((m) => (
              <div key={m.title} className="broadcast-card flex items-start gap-3 rounded-2xl p-4">
                <m.icon className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--color-primary)' }} />
                <div>
                  <h4 className="font-display text-lg font-bold uppercase">{m.title}</h4>
                  <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {m.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t py-6 text-center text-xs" style={{ borderColor: 'var(--border-card)', color: 'var(--text-muted)' }}>
        TURF AUCTION • BUILD YOUR TEAM. WIN THE MATCH.
      </footer>
    </div>
  );
}
