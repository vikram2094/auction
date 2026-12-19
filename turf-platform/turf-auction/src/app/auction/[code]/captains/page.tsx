'use client';

import React, { Suspense, use, useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Gavel,
  Play,
  Radio,
  Shield,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useAuctionStore } from '@/lib/store';

const emptySubscribe = () => () => {};

function HostCaptainRegistrationContent({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const router = useRouter();
  const {
    getAuctionByCode,
    syncRoomFromServer,
    hydrated,
    approveCaptain,
    rejectCaptain,
    reassignCaptainTeam,
    startAuction,
  } = useAuctionStore();

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const origin = useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => ''
  );

  const [lanBaseUrl, setLanBaseUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bundle = getAuctionByCode(code);

  // Detect LAN IP when host opens via localhost so mobile phones can scan the QR
  useEffect(() => {
    if (!origin) return;
    const url = new URL(origin);
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
      fetch('/api/network-info')
        .then((r) => r.json())
        .then((d) => {
          if (d.lanIp) {
            setLanBaseUrl(`${url.protocol}//${d.lanIp}${url.port ? `:${url.port}` : ''}`);
          }
        })
        .catch(() => {});
    }
  }, [origin]);

  // Push current bundle to room-sync and poll for incoming mobile captain registrations
  useEffect(() => {
    if (!bundle) return;
    fetch('/api/room-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'upsert_bundle', bundle }),
    }).catch(() => {});

    const id = setInterval(() => {
      syncRoomFromServer(bundle.auction.room_code);
    }, 1500);
    return () => clearInterval(id);
  }, [bundle, syncRoomFromServer]);

  if (!mounted || !hydrated) {
    return <div className="p-8" style={{ color: 'var(--text-muted)' }}>Loading Captain Registration...</div>;
  }

  if (!bundle) {
    return (
      <div className="mx-auto max-w-lg p-8 text-center">
        <h1 className="font-display text-3xl font-bold">ROOM NOT FOUND</h1>
        <Link href="/" className="mt-4 inline-block underline" style={{ color: 'var(--color-primary)' }}>
          Back Home
        </Link>
      </div>
    );
  }

  const token = bundle.auction.join_token || bundle.auction.room_code;
  const registrationPath = `/auction/${bundle.auction.room_code}/captain-register?token=${token}`;
  const effectiveOrigin = lanBaseUrl || origin;
  const registrationUrl = effectiveOrigin ? `${effectiveOrigin}${registrationPath}` : registrationPath;

  const captainEntries = bundle.participants.filter(
    (p) => p.role === 'captain' || p.approval_status === 'pending'
  );
  const approvedCaptains = bundle.participants.filter(
    (p) => p.role === 'captain' && p.approval_status !== 'pending' && Boolean(p.team_id)
  );
  const requiredTeamsCount = bundle.teams.length;
  const allTeamsAssigned = bundle.teams.every((t) => Boolean(t.captain_participant_id));
  const canStartAuction = allTeamsAssigned && approvedCaptains.length >= requiredTeamsCount;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(registrationUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleStartAuction = async () => {
    setError(null);
    const res = await startAuction(bundle.auction.room_code);
    if (!res.ok) {
      setError(res.error || 'Could not start auction.');
      return;
    }
    router.push(`/auction/${bundle.auction.room_code}`);
  };

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 space-y-6">
      {/* Top Header */}
      <div className="broadcast-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div className="flex items-center gap-3">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-xl text-white"
            style={{ background: 'linear-gradient(135deg, #2675F5 0%, #51C8F5 100%)' }}
          >
            <Gavel className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--color-accent)' }}>
              <span>TURF AUCTION</span>
              <span>•</span>
              <span className="font-mono" style={{ color: 'var(--color-primary)' }}>ROOM #{bundle.auction.room_code}</span>
            </div>
            <h1 className="font-display text-3xl font-extrabold uppercase tracking-wide">
              {bundle.auction.match_name}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 font-mono text-sm font-black"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'rgba(38, 117, 245, 0.14)',
              color: 'var(--color-accent)',
            }}
          >
            <Radio className="h-4 w-4 animate-pulse" />
            {approvedCaptains.length} / {requiredTeamsCount} CAPTAINS REGISTERED
          </div>

          <Link
            href={`/auction/${bundle.auction.room_code}/select-players`}
            className="broadcast-card inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold uppercase"
          >
            <Users className="h-4 w-4" /> Players &amp; Base Prices ({bundle.players.length})
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left/Center: Large QR Code Display */}
        <div className="broadcast-stage flex flex-col items-center justify-center rounded-3xl p-8 text-center text-[#F4F7FC] shadow-2xl lg:col-span-6">
          <span className="rounded-full bg-[#2675F5]/25 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#51C8F5]">
            Team Leads &amp; Players Onboarding
          </span>

          <h2 className="mt-4 font-display text-4xl font-extrabold uppercase tracking-wide text-white sm:text-5xl">
            SCAN TO JOIN &amp; REGISTER
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#9DB0CE]">
            Team captains (leads) and players can scan this QR code using their mobile phone to register for this auction.
          </p>

          <div className="mt-6 rounded-3xl bg-white p-5 shadow-2xl">
            <QRCodeSVG value={registrationUrl} size={230} level="M" />
          </div>

          <div className="mt-6 w-full max-w-md space-y-3">
            <div className="rounded-xl border border-white/10 bg-[#080F20]/80 px-4 py-2.5 font-mono text-xs text-[#9DB0CE] truncate">
              {registrationUrl}
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2675F5] px-5 py-2.5 text-xs font-bold uppercase text-white transition hover:bg-[#3985FF]"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Registration Link Copied!' : 'Copy Registration URL'}
              </button>
              <Link
                href={registrationPath}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-bold uppercase text-white hover:bg-white/10"
              >
                Open Mobile Form ↗
              </Link>
            </div>
          </div>
        </div>

        {/* Right: Live Captain Registration List & Team Assignment */}
        <div className="flex flex-col justify-between gap-5 lg:col-span-6">
          <div className="broadcast-card flex-1 rounded-3xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold uppercase tracking-wide">
                CAPTAIN REGISTRATION
              </h3>
              <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                {allTeamsAssigned
                  ? 'All teams assigned!'
                  : `Waiting for ${requiredTeamsCount - approvedCaptains.length} remaining captain(s)...`}
              </span>
            </div>

            {/* Teams Overview */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              {bundle.teams.map((t, idx) => {
                const cap = bundle.participants.find((p) => p.id === t.captain_participant_id);
                return (
                  <div
                    key={t.id}
                    className="flex items-center justify-between rounded-xl border p-3"
                    style={{
                      borderColor: cap ? 'var(--color-primary)' : 'var(--border-card)',
                      backgroundColor: 'var(--bg-elevated)',
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: t.color_hex }} />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold">
                          Team {idx + 1} – {t.name}
                        </div>
                        <div className="truncate text-[11px]" style={{ color: cap ? 'var(--color-accent)' : 'var(--text-muted)' }}>
                          {cap ? `✓ ${cap.display_name}` : 'Waiting for captain...'}
                        </div>
                      </div>
                    </div>
                    {cap ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--color-primary)' }} />
                    ) : (
                      <Clock className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Registered / Pending Captains List */}
            <div className="space-y-2.5 border-t pt-4" style={{ borderColor: 'var(--border-card)' }}>
              {captainEntries.length === 0 ? (
                <div
                  className="rounded-xl border border-dashed p-6 text-center text-xs"
                  style={{ borderColor: 'var(--border-card)', color: 'var(--text-muted)' }}
                >
                  No captains have scanned the QR code yet.
                </div>
              ) : (
                captainEntries.map((cap) => {
                  const targetTeamId = cap.team_id || cap.requested_team_id || '';
                  const assignedTeam = bundle.teams.find((t) => t.id === targetTeamId);
                  const isApproved = cap.role === 'captain' && cap.approval_status !== 'pending';
                  return (
                    <div
                      key={cap.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5"
                      style={{ borderColor: 'var(--border-card)', backgroundColor: 'var(--bg-elevated)' }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Shield
                          className="h-5 w-5 shrink-0"
                          style={{ color: assignedTeam?.color_hex ?? 'var(--color-primary)' }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm font-bold">
                            <span className="truncate">{cap.display_name}</span>
                            <span
                              className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                              style={{
                                backgroundColor: isApproved ? 'rgba(38, 117, 245, 0.16)' : 'rgba(81, 200, 245, 0.16)',
                                color: isApproved ? 'var(--color-primary)' : 'var(--color-accent)',
                              }}
                            >
                              {isApproved ? 'Approved' : 'Pending'}
                            </span>
                          </div>
                          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {assignedTeam?.name ?? 'No Team'} {cap.mobile ? `• ${cap.mobile}` : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <select
                          value={targetTeamId}
                          onChange={(e) => {
                            if (!e.target.value) return;
                            if (isApproved) {
                              reassignCaptainTeam(bundle.auction.room_code, cap.id, e.target.value);
                            } else {
                              approveCaptain(bundle.auction.room_code, cap.id, e.target.value);
                            }
                          }}
                          className="rounded-lg border px-2 py-1 text-xs"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-card)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          {bundle.teams.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                        </select>

                        {!isApproved && targetTeamId && (
                          <button
                            type="button"
                            onClick={() => approveCaptain(bundle.auction.room_code, cap.id, targetTeamId)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-white"
                            style={{ backgroundColor: 'var(--color-primary)' }}
                          >
                            <Check className="h-3.5 w-3.5" /> Approve
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => rejectCaptain(bundle.auction.room_code, cap.id)}
                          title="Remove captain"
                          className="inline-flex items-center gap-1 rounded-lg bg-red-500/15 px-2.5 py-1 text-xs font-bold text-red-400 hover:bg-red-500/25"
                        >
                          {isApproved ? <Trash2 className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-400">
              {error}
            </div>
          )}

          {/* START AUCTION BUTTON */}
          <div className="broadcast-card rounded-2xl p-5 space-y-2">
            <button
              type="button"
              disabled={!canStartAuction}
              onClick={handleStartAuction}
              className="flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base font-black uppercase tracking-wider text-white shadow-xl transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              <Play className="h-5 w-5" /> START LIVE AUCTION
            </button>
            {!canStartAuction && (
              <p className="text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                Enabled once all {requiredTeamsCount} teams have an approved captain assigned.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HostCaptainRegistrationPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <Suspense fallback={<div className="p-8">Loading QR Registration...</div>}>
        <HostCaptainRegistrationContent params={params} />
      </Suspense>
    </div>
  );
}

