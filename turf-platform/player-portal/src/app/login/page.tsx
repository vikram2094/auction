'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogIn, User } from 'lucide-react';
import { PortalNavbar } from '@/components/PortalNavbar';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { usePortalStore } from '@/lib/portal-store';

export default function PortalLoginPage() {
  const router = useRouter();
  const { isDemoMode, loginDemo, signInSupabase } = usePortalStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (isDemoMode) {
      if (!name.trim()) {
        setError('Enter your player name.');
        return;
      }
      loginDemo(name.trim());
      router.push('/dashboard');
      return;
    }
    const res = await signInSupabase(email, password);
    if (!res.ok) {
      setError(res.error || 'Login failed.');
      return;
    }
    router.push('/dashboard');
  };

  const inputStyle = {
    backgroundColor: 'var(--bg-elevated)',
    borderColor: 'var(--border-card)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="min-h-screen flex flex-col">
      <PortalNavbar />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
        <div className="tech-card rounded-3xl p-7 shadow-2xl">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl" style={{ backgroundColor: 'rgba(38, 117, 245, 0.16)', color: 'var(--color-primary)' }}>
              <LogIn className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-extrabold uppercase">PLAYER LOGIN</h1>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {isDemoMode ? 'Demo Account Switcher' : 'Supabase Authentication'}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isDemoMode ? (
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>
                  Player Name
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Rishabh Kulkarni"
                    style={inputStyle}
                    className="w-full rounded-xl border py-2.5 pl-10 pr-3 text-sm"
                  />
                </div>
              </div>
            ) : (
              <>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" style={inputStyle} className="w-full rounded-xl border px-3.5 py-2.5 text-sm" />
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" style={inputStyle} className="w-full rounded-xl border px-3.5 py-2.5 text-sm" />
              </>
            )}

            {error && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl py-3 text-sm font-black uppercase text-white"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              Sign In
            </button>
          </form>

          <p className="mt-4 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            New player?{' '}
            <Link href="/register" className="font-bold hover:underline" style={{ color: 'var(--color-primary)' }}>
              Register now
            </Link>
          </p>
        </div>
      </main>
      <MobileBottomNav />
    </div>
  );
}
