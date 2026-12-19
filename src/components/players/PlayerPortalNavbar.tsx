'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Award,
  Gavel,
  LayoutDashboard,
  LogIn,
  LogOut,
  Trophy,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useAuctionStore } from '@/lib/store';
import { AuthModal } from '@/components/AuthModal';

function PlayerPortalNavbarInner() {
  const pathname = usePathname();
  const { isDemoMode, user, logout, getMyPlayerProfile } = useAuctionStore();
  const [authOpen, setAuthOpen] = useState(false);
  const myProfile = getMyPlayerProfile();

  const navItems = [
    { href: '/players/register', label: 'Register', icon: UserPlus },
    { href: '/players/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/players/profile', label: 'My Profile', icon: Award },
    { href: '/players/auctions', label: 'Join Auction', icon: Trophy },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07090d]/95 backdrop-blur-xl">
        {isDemoMode && (
          <div className="border-b border-emerald-500/20 bg-emerald-500/10 px-4 py-1 text-center text-[11px] font-medium text-emerald-200">
            PLAYER PORTAL (LOCAL DEMO MODE) — Shared browser storage syncs directly with TURF AUCTION.
          </div>
        )}
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/players" className="group flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 shadow-lg shadow-amber-500/20 ring-1 ring-amber-400/50 transition-transform group-hover:scale-105">
              <Award className="h-5 w-5 text-slate-950" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-2xl font-extrabold tracking-wider text-white">
                  PLAYER <span className="text-amber-400">REGISTRATION</span>
                </span>
              </div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-400">
                Your Game. Your Profile. Your Auction.
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/"
              className="ml-2 flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <Gavel className="h-3.5 w-3.5 text-amber-400" />
              Turf Auction
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <div className="flex items-center gap-2">
                <div className="hidden items-center gap-2 rounded-lg border border-white/10 bg-[#141922] px-3 py-1.5 text-xs sm:flex">
                  <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="font-semibold text-slate-200">{user.display_name}</span>
                  {myProfile && (
                    <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                      {myProfile.player_id}
                    </span>
                  )}
                </div>
                <Link
                  href="/players/login"
                  className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  Switch
                </Link>
                <button
                  type="button"
                  onClick={() => logout()}
                  title="Sign out"
                  className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-400 transition hover:bg-red-500/15 hover:text-red-300"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
              >
                <LogIn className="h-4 w-4" />
                Login
              </button>
            )}
          </div>
        </div>
      </header>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  );
}

export function PlayerPortalNavbar() {
  return (
    <Suspense fallback={<div className="h-16 border-b border-white/10 bg-[#07090d]" />}>
      <PlayerPortalNavbarInner />
    </Suspense>
  );
}

