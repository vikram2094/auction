'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, LogIn, User, UserPlus } from 'lucide-react';
import { PortalNavbar } from '@/components/PortalNavbar';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { usePortalStore } from '@/lib/portal-store';

export default function PortalLoginPage() {
  const router = useRouter();
  const { isDemoMode, loginDemo, signInSupabase, signUpSupabase } = usePortalStore();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (isDemoMode) {
      if (!name.trim()) {
        setError('Enter your player name.');
        return;
      }
      loginDemo(name.trim());
      router.push('/player-portal/dashboard');
      return;
    }

    setSubmitting(true);
    if (mode === 'signup') {
      if (!name.trim()) {
        setSubmitting(false);
        setError('Enter your full name.');
        return;
      }
      const res = await signUpSupabase(email.trim(), password, name.trim());
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error || 'Could not create account.');
        return;
      }
      setNotice('Account created! Redirecting to complete your player profile...');
      setTimeout(() => router.push('/player-portal/register'), 800);
      return;
    }

    const res = await signInSupabase(email.trim(), password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Login failed.');
      return;
    }
    router.push('/player-portal/register');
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
        <div className="tech-card rounded-3xl p-7 shadow-2xl space-y-5">
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-2xl"
              style={{ backgroundColor: 'rgba(38, 117, 245, 0.16)', color: 'var(--color-primary)' }}
            >
              {mode === 'signup' ? <UserPlus className="h-6 w-6" /> : <LogIn className="h-6 w-6" />}
            </div>
            <div>
              <h1 className="font-display text-3xl font-extrabold uppercase">
                {isDemoMode ? 'PLAYER LOGIN' : mode === 'signup' ? 'CREATE ACCOUNT' : 'PLAYER LOGIN'}
              </h1>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {isDemoMode ? 'Demo Account Switcher' : 'Supabase Authentication'}
              </p>
            </div>
          </div>

          {!isDemoMode && (
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border p-1" style={{ borderColor: 'var(--border-card)', backgroundColor: 'var(--bg-elevated)' }}>
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                  setNotice(null);
                }}
                className="rounded-lg py-2 text-xs font-black uppercase transition"
                style={{
                  backgroundColor: mode === 'signin' ? 'var(--color-primary)' : 'transparent',
                  color: mode === 'signin' ? '#FFFFFF' : 'var(--text-muted)',
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                  setNotice(null);
                }}
                className="rounded-lg py-2 text-xs font-black uppercase transition"
                style={{
                  backgroundColor: mode === 'signup' ? 'var(--color-primary)' : 'transparent',
                  color: mode === 'signup' ? '#FFFFFF' : 'var(--text-muted)',
                }}
              >
                Create Account
              </button>
            </div>
          )}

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
                    placeholder="Your full name"
                    style={inputStyle}
                    className="w-full rounded-xl border py-2.5 pl-10 pr-3 text-sm"
                  />
                </div>
              </div>
            ) : (
              <>
                {mode === 'signup' && (
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name"
                    style={inputStyle}
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                  />
                )}
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  style={inputStyle}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 characters)"
                  style={inputStyle}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                />
              </>
            )}

            {error && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                {error}
              </div>
            )}

            {notice && (
              <div className="flex items-center gap-2 rounded-xl border border-[#35D3F2]/40 bg-[#35D3F2]/10 px-3 py-2 text-xs text-[#35D3F2]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{notice}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl py-3 text-sm font-black uppercase text-white disabled:opacity-50"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              {submitting
                ? 'Please wait...'
                : isDemoMode
                  ? 'Sign In'
                  : mode === 'signup'
                    ? 'Create Account & Continue'
                    : 'Sign In'}
            </button>
          </form>

          <p className="text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            Already signed in?{' '}
            <Link href="/player-portal/register" className="font-bold hover:underline" style={{ color: 'var(--color-primary)' }}>
              Go to Player Registration
            </Link>
          </p>
        </div>
      </main>
      <MobileBottomNav />
    </div>
  );
}
