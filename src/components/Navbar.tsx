'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Gavel, LogIn, LogOut, PlusCircle, Radio, Trophy, UserCheck, Users } from 'lucide-react';
import { useAuctionStore } from '@/lib/store';
import { AuthModal } from '@/components/AuthModal';

function NavbarInner() {
  const pathname = usePathname();
  const { isDemoMode, user, logout } = useAuctionStore();
  const [authOpen, setAuthOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07090d]/90 backdrop-blur-xl">
        {isDemoMode && (
          <div className="border-b border-amber-500/20 bg-amber-500/10 px-4 py-1 text-center text-[11px] font-medium text-amber-200">
            LOCAL DEMO MODE — Sample data &amp; same-browser tab sync active. Configure Supabase env vars for cross-device realtime sync.
          </div>
        )}
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="group flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-lg shadow-emerald-500/20 ring-1 ring-emerald-400/40 transition-transform group-hover:scale-105">
              <Gavel className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-2xl font-extrabold tracking-wider text-white">
                  TURF <span className="text-emerald-400">AUCTION</span>
                </span>
                <span className="hidden rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-amber-400 ring-1 ring-amber-500/30 sm:inline-block">
                  LIVE IPL STYLE
                </span>
              </div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                Build Your Team. Win The Match.
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/create"
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                pathname === '/create'
                  ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <PlusCircle className="h-4 w-4" />
              Create Auction
            </Link>
            <Link
              href="/join"
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                pathname?.startsWith('/join')
                  ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Users className="h-4 w-4" />
              Join Room
            </Link>
            <Link
              href="/auction/TURF24/lobby"
              className="flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              <Radio className="h-4 w-4 text-emerald-400" />
              Demo Room
            </Link>
            <Link
              href="/auction/CUP99/results"
              className="flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              <Trophy className="h-4 w-4 text-amber-400" />
              Sample Results
            </Link>
            <Link
              href="/players"
              className="flex items-center gap-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-amber-300 transition hover:bg-amber-500/20"
            >
              Player Portal
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <div className="flex items-center gap-2">
                <div className="hidden items-center gap-2 rounded-lg border border-white/10 bg-[#141922] px-3 py-1.5 text-xs sm:flex">
                  <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="font-semibold text-slate-200">{user.display_name}</span>
                </div>
                <button
                  onClick={() => setAuthOpen(true)}
                  className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  Switch
                </button>
                <button
                  onClick={() => logout()}
                  title="Sign out"
                  className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-400 transition hover:bg-red-500/15 hover:text-red-300"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAuthOpen(true)}
                className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
              >
                <LogIn className="h-4 w-4" />
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  );
}

export function Navbar() {
  return (
    <Suspense fallback={<div className="h-16 border-b border-white/10 bg-[#07090d]/90" />}>
      <NavbarInner />
    </Suspense>
  );
}
