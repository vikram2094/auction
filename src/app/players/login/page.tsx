'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogIn, User } from 'lucide-react';
import { PlayerPortalNavbar } from '@/components/players/PlayerPortalNavbar';
import { useAuctionStore } from '@/lib/store';

export default function PlayerLoginPage() {
  const router = useRouter();
  const { isDemoMode, loginDemo, signInWithSupabase } = useAuctionStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (isDemoMode) {
      if (!name.trim()) {
        setError('Enter your player name to continue.');
        return;
      }
      loginDemo(name.trim(), email.trim() || undefined);
      router.push('/players/dashboard');
      return;
    }

    setLoading(true);
    const res = await signInWithSupabase(email, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error || 'Login failed.');
      return;
    }
    router.push('/players/dashboard');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <PlayerPortalNavbar />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
        <div className="rounded-3xl border border-white/10 bg-[#0d1117] p-7 shadow-2xl">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
              <LogIn className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-extrabold uppercase text-white">
                PLAYER LOGIN
              </h1>
              <p className="text-xs text-slate-400">
                {isDemoMode ? 'Demo Account Switcher' : 'Sign in with your Supabase account'}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isDemoMode ? (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-400">
                  Player Display Name
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Rohan Sharma"
                    className="w-full rounded-xl border border-white/10 bg-[#141922] py-2.5 pl-10 pr-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-400">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#141922] px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-400">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#141922] px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </>
            )}

            {error && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-black uppercase text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              {loading ? 'Signing In...' : 'Continue to Dashboard'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-400">
            New player?{' '}
            <Link href="/players/register" className="font-bold text-amber-400 hover:underline">
              Register your cricket profile
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

