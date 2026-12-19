'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Award,
  BarChart3,
  LayoutDashboard,
  LogIn,
  LogOut,
  Medal,
  Moon,
  Sun,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { usePortalStore } from '@/lib/portal-store';
import { useTheme } from '@/lib/theme';

function PortalNavbarInner() {
  const pathname = usePathname();
  const { isDemoMode, user, myProfile, logout } = usePortalStore();
  const { theme, toggleTheme } = useTheme();

  const links = [
    { href: '/', label: 'Auction', icon: LayoutDashboard },
    { href: '/player-portal/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/player-portal/register', label: 'Register', icon: UserPlus },
    { href: '/player-portal/profile', label: 'Profile', icon: Award },
    { href: '/player-portal/performance', label: 'Performance', icon: BarChart3 },
    { href: '/player-portal/rankings', label: 'Rankings', icon: Medal },
  ];

  return (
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
          TURF PLAYER PORTAL — Local Demo Mode active. Connect Supabase env vars for cloud sync.
        </div>
      )}

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/player-portal" className="group flex items-center gap-3 min-w-0">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-lg transition-transform group-hover:scale-105"
            style={{
              background: 'linear-gradient(135deg, #2675F5 0%, #51C8F5 100%)',
            }}
          >
            <Award className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="block truncate font-display text-xl font-extrabold tracking-wider sm:text-2xl">
              TURF <span style={{ color: 'var(--color-primary)' }}>PLAYER PORTAL</span>
            </span>
            <p
              className="truncate text-[10px] font-bold uppercase tracking-[0.22em]"
              style={{ color: 'var(--color-accent)' }}
            >
              Your Game. Your Identity.
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {links.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition"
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

        <div className="flex items-center gap-2 shrink-0">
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
              <Link
                href="/player-portal/profile"
                className="hidden items-center gap-2 rounded-xl border px-3 py-1.5 text-xs sm:flex"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-card)',
                }}
              >
                <UserCheck className="h-3.5 w-3.5" style={{ color: 'var(--color-accent)' }} />
                <span className="max-w-[120px] truncate font-semibold">{user.display_name}</span>
                {myProfile && (
                  <span
                    className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-white"
                    style={{ backgroundColor: 'var(--color-primary)' }}
                  >
                    {myProfile.player_id}
                  </span>
                )}
              </Link>
              <Link
                href="/player-portal/login"
                className="rounded-xl border px-3 py-1.5 text-xs font-semibold transition hover:opacity-80"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-card)',
                }}
              >
                Switch
              </Link>
              <button
                type="button"
                onClick={() => logout()}
                title="Sign out"
                className="rounded-xl border p-2 text-red-400 transition hover:bg-red-500/10"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-card)',
                }}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/player-portal/login"
              className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:opacity-90"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              <LogIn className="h-4 w-4" /> Login
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export function PortalNavbar() {
  return (
    <Suspense fallback={<div className="h-16 border-b" style={{ borderColor: 'var(--border-card)' }} />}>
      <PortalNavbarInner />
    </Suspense>
  );
}
