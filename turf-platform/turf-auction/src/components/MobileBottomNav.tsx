'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Award, BarChart3, Home, LayoutDashboard, Medal } from 'lucide-react';

function MobileBottomNavInner() {
  const pathname = usePathname();
  const items = [
    { href: '/player-portal', label: 'Portal', icon: Home },
    { href: '/player-portal/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/player-portal/performance', label: 'Stats', icon: BarChart3 },
    { href: '/player-portal/rankings', label: 'Ranks', icon: Medal },
    { href: '/player-portal/profile', label: 'Profile', icon: Award },
  ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t backdrop-blur-xl md:hidden"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-card)',
      }}
    >
      {items.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className="flex flex-col items-center justify-center gap-0.5 py-2.5 text-[10px] font-bold uppercase tracking-wider transition"
            style={{
              color: active ? 'var(--color-primary)' : 'var(--text-muted)',
            }}
          >
            <item.icon className="h-4 w-4" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileBottomNav() {
  return (
    <Suspense fallback={null}>
      <MobileBottomNavInner />
    </Suspense>
  );
}

