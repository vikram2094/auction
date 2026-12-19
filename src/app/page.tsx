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
  Timer,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { AuctionCard } from '@/components/AuctionCard';
import { useAuctionStore } from '@/lib/store';

export default function LandingPage() {
  const router = useRouter();
  const { auctions, hydrated } = useAuctionStore();
  const [quickCode, setQuickCode] = useState('');

  const auctionList = Object.values(auctions).sort(
    (a, b) => new Date(b.auction.created_at).getTime() - new Date(a.auction.created_at).getTime()
  );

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
        <section className="relative overflow-hidden border-b border-white/10">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-emerald-300">
                  <Radio className="h-3.5 w-3.5 animate-pulse" />
                  3–5 Minute Turf Team Selection
                </div>

                <h1 className="mt-5 font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-tight text-white sm:text-7xl">
                  IPL-STYLE LIVE{' '}
                  <span className="bg-gradient-to-r from-emerald-400 via-amber-300 to-amber-500 bg-clip-text text-transparent">
                    TURF CRICKET
                  </span>{' '}
                  AUCTION
                </h1>

                <p className="mt-4 max-w-2xl text-base text-slate-300 sm:text-lg">
                  Stop wasting 25 minutes arguing over teams before every match. Create a private room,
                  add your friends, bid live in real time, and lock balanced squads in under 5 minutes.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <Link
                    href="/create"
                    className="inline-flex items-center gap-2.5 rounded-2xl bg-emerald-500 px-6 py-4 text-sm font-black uppercase tracking-wider text-slate-950 shadow-xl shadow-emerald-500/25 transition hover:bg-emerald-400"
                  >
                    <PlusCircle className="h-5 w-5" />
                    Create Auction
                  </Link>
                  <Link
                    href="/join"
                    className="inline-flex items-center gap-2.5 rounded-2xl border border-amber-500/40 bg-amber-500/15 px-6 py-4 text-sm font-black uppercase tracking-wider text-amber-300 transition hover:bg-amber-500/25"
                  >
                    <QrCode className="h-5 w-5" />
                    Join Auction
                  </Link>
                </div>

                {/* Quick Room Code Join */}
                <form onSubmit={handleQuickJoin} className="mt-6 flex max-w-md gap-2">
                  <input
                    type="text"
                    value={quickCode}
                    onChange={(e) => setQuickCode(e.target.value.toUpperCase())}
                    placeholder="Enter Room Code (e.g. TURF24)"
                    maxLength={8}
                    className="flex-1 rounded-xl border border-white/15 bg-[#0d1117] px-4 py-3 font-mono text-sm font-bold uppercase tracking-widest text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-white/20"
                  >
                    Go <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              </div>

              {/* Broadcast Preview Card */}
              <div className="lg:col-span-5">
                <div className="relative rounded-3xl border border-white/15 bg-gradient-to-b from-[#141b26] to-[#0b0f15] p-6 shadow-2xl">
                  <div className="absolute inset-x-0 top-0 h-1.5 rounded-t-3xl bg-gradient-to-r from-emerald-500 via-amber-400 to-emerald-500" />
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-amber-400">ROOM #TURF24</span>
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-bold text-emerald-300 ring-1 ring-emerald-500/30">
                      LIVE DEMO READY
                    </span>
                  </div>

                  <div className="mt-5 flex items-center gap-4">
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/30 to-amber-500/20 font-display text-3xl font-black text-white ring-2 ring-amber-400/40">
                      AS
                    </div>
                    <div>
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                        All-Rounder
                      </span>
                      <h3 className="mt-1 font-display text-3xl font-extrabold text-white">
                        AARAV SHARMA
                      </h3>
                      <p className="font-mono text-xs text-slate-400">BAT 88 • BOWL 82 • OVR 86</p>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-[#07090d] p-4 ring-1 ring-white/10">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                        Highest Bid
                      </div>
                      <div className="font-mono text-2xl font-black text-amber-400">240 Cr</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                        Leading Team
                      </div>
                      <div className="font-display text-xl font-bold text-emerald-400">TURF TITANS</div>
                    </div>
                  </div>

                  <div className="mt-5 flex gap-2">
                    <Link
                      href="/auction/TURF24/lobby"
                      className="flex-1 rounded-xl bg-amber-500 py-3 text-center text-xs font-black uppercase tracking-wider text-slate-950 transition hover:bg-amber-400"
                    >
                      Launch Live Demo Room
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="border-b border-white/10 bg-[#090c11]">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                  Built For Turf Nights
                </span>
                <h2 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-wide text-white sm:text-4xl">
                  HOW TURF AUCTION WORKS
                </h2>
              </div>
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
                  title: 'Friends Join Fast',
                  desc: 'Share a 6-character code or QR. Friends join from mobile or play on one shared TV screen.',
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
                <div
                  key={item.step}
                  className="rounded-2xl border border-white/10 bg-[#0d1117] p-5 transition hover:border-emerald-500/30"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                      <item.icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs font-black text-slate-500">STEP {item.step}</span>
                  </div>
                  <h3 className="font-display text-xl font-bold uppercase tracking-wide text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{item.desc}</p>
                </div>
              ))}
            </div>

            {/* 3 Modes Strip */}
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
                <div
                  key={m.title}
                  className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#111620] p-4"
                >
                  <m.icon className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                  <div>
                    <h4 className="font-display text-lg font-bold uppercase text-white">{m.title}</h4>
                    <p className="mt-0.5 text-xs text-slate-400">{m.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PREVIOUS & ACTIVE AUCTIONS */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
                Match Rooms
              </span>
              <h2 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-wide text-white">
                ACTIVE &amp; PREVIOUS AUCTIONS
              </h2>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Timer className="h-4 w-4 text-emerald-400" />
              Instant room recovery on refresh
            </div>
          </div>

          {!hydrated ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-48 animate-pulse rounded-2xl bg-[#0d1117]" />
              ))}
            </div>
          ) : auctionList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-sm text-slate-400">
              No auctions yet. Create your first turf auction!
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {auctionList.map((bundle) => (
                <AuctionCard key={bundle.auction.id} bundle={bundle} />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-white/10 bg-[#07090d] py-6 text-center text-xs text-slate-500">
        TURF AUCTION • BUILD YOUR TEAM. WIN THE MATCH.
      </footer>
    </div>
  );
}
