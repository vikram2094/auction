'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Award, Gavel, LogIn, LogOut, Moon, PlusCircle, Sun, UserCheck, Users } from 'lucide-react';
import { useAuctionStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { AuthModal } from '@/components/AuthModal';

function NavbarInner() {
  const pathname = usePathname();
  const { isDemoMode, user, logout } = useAuctionStore();
  const { theme, toggleTheme } = useTheme();
  const [authOpen, setAuthOpen] = useState(false);

  return (
    <>
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-xl transition-colors"
        style={{
          backgroundColor: theme === 'dark' ? 'rgba(8, 15, 32, 0.90)' : 'rgba(244, 247, 252, 0.92)',
          borderColor: 'var(--border-card)',
        }}
      >
        {isDemoMode && (
          <div
            className="border-b px-4 py-1 text-center text-[11px] font-medium"
            style={{
              borderColor: 'var(--border-card)',
              backgroundColor: theme === 'dark' ? 'rgba(57, 133, 255, 0.12)' : 'rgba(38, 117, 245, 0.08)',
              color: 'var(--color-primary)',
            }}
          >
            LOCAL MODE — Live cross-device Wi-Fi sync active. Configure Supabase env vars for cloud persistence.
          </div>
        )}
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="group flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-lg transition-transform group-hover:scale-105"
              style={{ background: 'linear-gradient(135deg, #2675F5 0%, #51C8F5 100%)' }}
            >
              <Gavel className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-2xl font-extrabold tracking-wider">
                  TURF <span style={{ color: 'var(--color-primary)' }}>AUCTION</span>
                </span>
                <span
                  className="hidden rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-widest sm:inline-block"
                  style={{ backgroundColor: 'rgba(81, 200, 245, 0.16)', color: 'var(--color-accent)' }}
                >
                  BROADCAST LIVE
                </span>
              </div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em]" style={{ color: 'var(--text-muted)' }}>
                Build Your Team. Win The Match.
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {[
              { href: '/create', label: 'Create Auction', icon: PlusCircle },
              { href: '/join', label: 'Join Room', icon: Users },
              { href: '/registered-players', label: 'Registered Players', icon: UserCheck },
              { href: '/player-portal', label: 'Player Portal', icon: Award },
            ].map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition"
                  style={
                    active
                      ? {
                          backgroundColor: 'rgba(38, 117, 245, 0.14)',
                          color: 'var(--color-primary)',
                          border: '1px solid var(--border-subtle)',
                        }
                      : { color: 'var(--text-muted)' }
                  }
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Light and Dark Mode"
              className="flex h-9 w-9 items-center justify-center rounded-xl border transition hover:scale-105"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-card)',
                color: 'var(--color-primary)',
              }}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {user ? (
              <div className="flex items-center gap-2">
                <div
                  className="hidden items-center gap-2 rounded-xl border px-3 py-1.5 text-xs sm:flex"
                  style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-card)' }}
                >
                  <UserCheck className="h-3.5 w-3.5" style={{ color: 'var(--color-accent)' }} />
                  <span className="font-semibold">{user.display_name}</span>
                </div>
                <button
                  onClick={() => setAuthOpen(true)}
                  className="rounded-xl border px-3 py-1.5 text-xs font-semibold transition hover:opacity-80"
                  style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-card)' }}
                >
                  Switch
                </button>
                <button
                  onClick={() => logout()}
                  title="Sign out"
                  className="rounded-xl border p-1.5 text-red-400 transition hover:bg-red-500/15"
                  style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-card)' }}
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAuthOpen(true)}
                className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-white shadow-lg transition hover:opacity-90"
                style={{ backgroundColor: 'var(--color-primary)' }}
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
    <Suspense fallback={<div className="h-16 border-b" style={{ borderColor: 'var(--border-card)' }} />}>
      <NavbarInner />
    </Suspense>
  );
}
