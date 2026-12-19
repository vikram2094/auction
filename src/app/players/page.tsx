'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardList,
  LogIn,
  ShieldCheck,
  Trophy,
  UserPlus,
} from 'lucide-react';
import { PlayerPortalNavbar } from '@/components/players/PlayerPortalNavbar';
import { PlayerRegistrationCard } from '@/components/players/PlayerRegistrationCard';
import { useAuctionStore } from '@/lib/store';

export default function PlayersHomePage() {
  const { getMyPlayerProfile, playerProfiles } = useAuctionStore();
  const myProfile = getMyPlayerProfile();
  const featuredProfile = myProfile ?? playerProfiles[0] ?? null;

  return (
    <div className="min-h-screen flex flex-col">
      <PlayerPortalNavbar />

      <main className="flex-1">
        {/* HERO */}
        <section className="border-b border-white/10">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-amber-300">
                  <Award className="h-3.5 w-3.5" />
                  Official Player Portal
                </div>

                <h1 className="mt-5 font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-tight text-white sm:text-7xl">
                  YOUR GAME.{' '}
                  <span className="bg-gradient-to-r from-emerald-400 via-amber-300 to-amber-500 bg-clip-text text-transparent">
                    YOUR PROFILE.
                  </span>{' '}
                  YOUR AUCTION.
                </h1>

                <p className="mt-4 max-w-2xl text-base text-slate-300 sm:text-lg">
                  Create your permanent turf cricket profile once, get a unique Player ID, and join
                  any TURF AUCTION room with one code.
                </p>

                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href="/players/register"
                    className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-6 py-4 text-sm font-black uppercase tracking-wider text-slate-950 shadow-xl shadow-emerald-500/20 transition hover:bg-emerald-400"
                  >
                    <UserPlus className="h-5 w-5" />
                    Register as a Player
                  </Link>
                  <Link
                    href="/players/login"
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 py-4 text-sm font-bold uppercase tracking-wider text-white transition hover:bg-white/10"
                  >
                    <LogIn className="h-5 w-5 text-amber-400" />
                    Player Login
                  </Link>
                  <Link
                    href="/players/auctions"
                    className="inline-flex items-center gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/15 px-5 py-4 text-sm font-black uppercase tracking-wider text-amber-300 transition hover:bg-amber-500/25"
                  >
                    <Trophy className="h-5 w-5" />
                    Join an Auction
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5">
                {featuredProfile && (
                  <div className="space-y-2">
                    <div className="text-xs font-bold uppercase tracking-widest text-slate-400">
                      {myProfile ? 'My Cricket Profile' : 'Sample Player Card'}
                    </div>
                    <PlayerRegistrationCard profile={featuredProfile} showPrivate={Boolean(myProfile)} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* QUICK PORTAL ACTIONS */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: 'Register Profile',
                desc: '4-step onboarding with photo, cricket role & optional 1–10 skill ratings.',
                href: '/players/register',
                icon: UserPlus,
                cta: 'Create Profile',
              },
              {
                title: 'My Cricket Profile',
                desc: 'View your verified Player ID card and update your stats anytime.',
                href: '/players/profile',
                icon: Award,
                cta: 'View Profile',
              },
              {
                title: 'Join an Auction',
                desc: 'Enter an auction code from your host and request participation.',
                href: '/players/auctions',
                icon: Trophy,
                cta: 'Enter Code',
              },
              {
                title: 'Player Dashboard',
                desc: 'Track pending approvals, approved auctions, and past match history.',
                href: '/players/dashboard',
                icon: ClipboardList,
                cta: 'Open Dashboard',
              },
            ].map((card) => (
              <Link
                key={card.title}
                href={card.href}
                className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0d1117] p-5 transition hover:border-emerald-500/40"
              >
                <div>
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                    <card.icon className="h-5 w-5" />
                  </div>
                  <h2 className="font-display text-xl font-bold uppercase tracking-wide text-white">
                    {card.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{card.desc}</p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400 group-hover:text-emerald-300">
                  {card.cta} <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="border-t border-white/10 bg-[#090c11]">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
            <div className="mb-8">
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                Seamless Sync
              </span>
              <h2 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-wide text-white">
                HOW IT CONNECTS TO TURF AUCTION
              </h2>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {[
                {
                  icon: ShieldCheck,
                  title: '1. Get Your Unique Player ID',
                  desc: 'Register once and receive a permanent TA-XXXX Player ID. Your mobile number stays private from other players.',
                },
                {
                  icon: Trophy,
                  title: '2. Request or Get Imported',
                  desc: 'Enter an auction code to request entry, or share your Player ID so the host can import you directly.',
                },
                {
                  icon: CheckCircle2,
                  title: '3. Go Live on the Auction Block',
                  desc: 'Once approved by the host, your photo, role, and ratings appear automatically in the live auction room.',
                },
              ].map((s) => (
                <div key={s.title} className="rounded-2xl border border-white/10 bg-[#0d1117] p-5">
                  <s.icon className="h-6 w-6 text-amber-400" />
                  <h3 className="mt-3 font-display text-xl font-bold uppercase text-white">{s.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

