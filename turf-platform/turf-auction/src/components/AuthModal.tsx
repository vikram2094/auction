'use client';

import React, { useState } from 'react';
import { X, ShieldCheck, User } from 'lucide-react';
import { useAuctionStore } from '@/lib/store';

export function AuthModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { isDemoMode, loginDemo, signInWithSupabase, signUpWithSupabase } = useAuctionStore();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isDemoMode) {
      if (!displayName.trim()) {
        setError('Please enter your player display name.');
        return;
      }
      loginDemo(displayName.trim(), email.trim() || undefined);
      onClose();
      return;
    }

    setLoading(true);
    const res =
      mode === 'login'
        ? await signInWithSupabase(email, password)
        : await signUpWithSupabase(email, password, displayName);
    setLoading(false);

    if (!res.ok) {
      setError(res.error || 'Authentication failed.');
    } else {
      onClose();
    }
  };

  const inputStyle = {
    backgroundColor: 'var(--bg-elevated)',
    borderColor: 'var(--border-card)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="broadcast-card w-full max-w-md rounded-2xl p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-lg"
              style={{ backgroundColor: 'rgba(38, 117, 245, 0.16)', color: 'var(--color-primary)' }}
            >
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold tracking-wide">
                {isDemoMode ? 'PLAYER PROFILE' : mode === 'login' ? 'SIGN IN' : 'CREATE ACCOUNT'}
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {isDemoMode ? 'Local Demo Identity (no password required)' : 'Supabase Authentication'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 transition hover:opacity-75"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!isDemoMode && (
          <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl p-1" style={{ backgroundColor: 'var(--bg-elevated)' }}>
            <button
              type="button"
              onClick={() => setMode('login')}
              className="rounded-lg py-1.5 text-xs font-bold transition"
              style={
                mode === 'login'
                  ? { backgroundColor: 'var(--color-primary)', color: '#FFFFFF' }
                  : { color: 'var(--text-muted)' }
              }
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className="rounded-lg py-1.5 text-xs font-bold transition"
              style={
                mode === 'register'
                  ? { backgroundColor: 'var(--color-primary)', color: '#FFFFFF' }
                  : { color: 'var(--text-muted)' }
              }
            >
              Register
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {(isDemoMode || mode === 'register') && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Player Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your full name"
                  style={inputStyle}
                  className="w-full rounded-xl border py-2 pl-9 pr-3 text-sm focus:outline-none"
                />
              </div>
            </div>
          )}

          {!isDemoMode && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  style={inputStyle}
                  className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={inputStyle}
                  className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none"
                />
              </div>
            </>
          )}

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl py-2.5 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-50"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            {loading
              ? 'Please wait...'
              : isDemoMode
                ? 'Continue as Player'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
