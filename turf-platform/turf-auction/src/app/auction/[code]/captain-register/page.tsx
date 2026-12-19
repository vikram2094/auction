'use client';

import React, { Suspense, use, useEffect, useState, useSyncExternalStore } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, Clock, ExternalLink, Phone, RefreshCw, Shield, User, Users } from 'lucide-react';
import { useAuctionStore } from '@/lib/store';

const emptySubscribe = () => () => {};

function CaptainMobileRegisterContent({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const searchParams = useSearchParams();
  const router = useRouter();
  const { getAuctionByCode, syncRoomFromServer, registerCaptainViaQR, hydrated } = useAuctionStore();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const token = searchParams.get('token') ?? '';
  const bundle = getAuctionByCode(code);

  const [entryMode, setEntryMode] = useState<'captain' | 'player'>('captain');
  const [initialSyncDone, setInitialSyncDone] = useState(false);
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [teamId, setTeamId] = useState('');
  const [teamDisplayName, setTeamDisplayName] = useState('');
  const [participantId, setParticipantId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Restore saved captain session on refresh for this room
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(`turf_captain_pid_${code.toUpperCase()}`);
      if (saved) setParticipantId(saved);
    } catch {
      // ignore
    }
  }, [code]);

  useEffect(() => {
    let active = true;
    syncRoomFromServer(code).finally(() => {
      if (active) setInitialSyncDone(true);
    });
    const id = setInterval(() => {
      syncRoomFromServer(code);
    }, 1500);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [code, syncRoomFromServer]);

  const myParticipant =
    bundle && participantId
      ? bundle.participants.find((p) => p.id === participantId) ?? null
      : null;

  // Auto-navigate to dedicated Mobile Captain Bidding Screen when approved & auction starts
  useEffect(() => {
    if (!bundle || !myParticipant) return;
    const isApproved = myParticipant.role === 'captain' && myParticipant.approval_status === 'approved';
    if (isApproved && bundle.auction.status === 'live') {
      router.push(
        `/auction/${bundle.auction.room_code}/captain?captainId=${encodeURIComponent(myParticipant.id)}`
      );
    }
  }, [bundle, myParticipant, router]);

  if (!mounted || (!bundle && (!hydrated || !initialSyncDone))) {
    return (
      <div className="min-h-screen bg-[#080F20] p-6 text-[#F4F7FC] flex flex-col items-center justify-center text-center">
        <RefreshCw className="h-8 w-8 animate-spin text-[#3985FF]" />
        <p className="mt-3 text-sm font-semibold text-[#9DB0CE]">
          Connecting to auction room #{code.toUpperCase()}...
        </p>
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="min-h-screen bg-[#080F20] p-8 text-center text-[#F4F7FC] flex flex-col items-center justify-center">
        <Shield className="h-12 w-12 text-red-400" />
        <h1 className="mt-3 font-display text-3xl font-bold">AUCTION NOT FOUND</h1>
        <p className="mt-2 max-w-sm text-sm text-[#9DB0CE]">
          Room #{code.toUpperCase()} was not found. Make sure the host has the QR Registration screen open on the same Wi-Fi.
        </p>
        <button
          type="button"
          onClick={() => syncRoomFromServer(code)}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#2675F5] px-5 py-2.5 text-xs font-bold uppercase text-white"
        >
          <RefreshCw className="h-4 w-4" /> Retry Connection
        </button>
      </div>
    );
  }

  const invalidToken = Boolean(bundle.auction.join_token && token && token !== bundle.auction.join_token);
  const closedRoom = bundle.auction.status !== 'lobby';

  if (invalidToken || (closedRoom && !myParticipant)) {
    return (
      <div className="min-h-screen bg-[#080F20] p-8 text-center text-[#F4F7FC] flex flex-col items-center justify-center">
        <Shield className="h-12 w-12 text-red-400" />
        <h1 className="mt-3 font-display text-3xl font-bold uppercase">REGISTRATION UNAVAILABLE</h1>
        <p className="mt-2 max-w-sm text-sm text-[#9DB0CE]">
          {invalidToken
            ? 'Invalid or expired QR joining token.'
            : 'Captain registration is closed because this auction has already started or ended.'}
        </p>
      </div>
    );
  }

  const availableTeams = bundle.teams.filter((t) => !t.captain_participant_id);
  const effectiveTeamId = teamId || availableTeams[0]?.id || '';
  const selectedTeamObj = bundle.teams.find((t) => t.id === effectiveTeamId);
  const portalRegisterUrl =
    typeof window !== 'undefined'
      ? `${window.location.protocol}//${window.location.hostname}:3002/register`
      : 'http://localhost:3002/register';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!effectiveTeamId) {
      setError('No available team selected.');
      return;
    }
    setSubmitting(true);
    const res = await registerCaptainViaQR(bundle.auction.room_code, token, {
      fullName,
      mobile,
      teamId: effectiveTeamId,
    });
    setSubmitting(false);
    if (!res.ok || !res.participantId) {
      setError(res.error || 'Registration failed.');
      return;
    }
    try {
      sessionStorage.setItem(`turf_captain_pid_${bundle.auction.room_code.toUpperCase()}`, res.participantId);
    } catch {
      // ignore
    }
    setParticipantId(res.participantId);
  };

  return (
    <div className="min-h-screen bg-[#080F20] px-4 py-8 text-[#F4F7FC]">
      <div className="mx-auto max-w-md space-y-5">
        <div className="rounded-3xl border border-[#3985FF]/35 bg-[#111D34] p-6 shadow-2xl">
          <div className="mb-5 border-b border-white/10 pb-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#35D3F2]">
                TURF AUCTION • CAPTAIN ENTRY
              </span>
              <span className="rounded bg-[#2675F5] px-2 py-0.5 font-mono text-xs font-bold text-white">
                #{bundle.auction.room_code}
              </span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-extrabold uppercase text-white">
              {bundle.auction.match_name}
            </h1>
            <p className="mt-1 text-xs text-[#9DB0CE]">
              {bundle.teams.length} Teams • {bundle.settings.starting_budget} Cr Purse • {bundle.players.length} Players
            </p>
          </div>

          {!myParticipant && (
            <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-[#080F20] p-1">
              <button
                type="button"
                onClick={() => {
                  setEntryMode('captain');
                  setError(null);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-black uppercase transition"
                style={{
                  backgroundColor: entryMode === 'captain' ? '#2675F5' : 'transparent',
                  color: entryMode === 'captain' ? '#FFFFFF' : '#9DB0CE',
                }}
              >
                <Shield className="h-3.5 w-3.5" /> Team Lead
              </button>
              <button
                type="button"
                onClick={() => {
                  setEntryMode('player');
                  setError(null);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-black uppercase transition"
                style={{
                  backgroundColor: entryMode === 'player' ? '#2675F5' : 'transparent',
                  color: entryMode === 'player' ? '#FFFFFF' : '#9DB0CE',
                }}
              >
                <Users className="h-3.5 w-3.5" /> Player
              </button>
            </div>
          )}

          {myParticipant ? (
            <div className="space-y-4 py-4 text-center">
              {myParticipant.approval_status === 'approved' ? (
                <>
                  <CheckCircle2 className="mx-auto h-12 w-12 text-[#35D3F2]" />
                  <h2 className="font-display text-2xl font-bold uppercase text-white">
                    APPROVED! READY FOR AUCTION
                  </h2>
                  <p className="text-xs text-[#9DB0CE]">
                    Waiting for host to start the auction. Your bidding screen will open automatically!
                  </p>
                </>
              ) : (
                <>
                  <Clock className="mx-auto h-12 w-12 animate-pulse text-[#3985FF]" />
                  <h2 className="font-display text-2xl font-bold uppercase text-white">
                    WAITING FOR HOST APPROVAL
                  </h2>
                  <p className="text-xs text-[#9DB0CE]">
                    Registered as <strong>{myParticipant.display_name}</strong> for{' '}
                    <strong>{selectedTeamObj?.name}</strong>. Once the host approves and starts the auction,
                    your mobile bidding screen will launch automatically.
                  </p>
                </>
              )}
            </div>
          ) : entryMode === 'player' ? (
            <div className="space-y-4 py-3 text-center">
              <Users className="mx-auto h-11 w-11 text-[#51C8F5]" />
              <h2 className="font-display text-2xl font-bold uppercase text-white">
                PLAYER REGISTRATION
              </h2>
              <p className="text-xs leading-relaxed text-[#9DB0CE]">
                Register your cricket profile, photo, role, and ratings in the{' '}
                <strong className="text-white">Player Portal</strong>. Once registered, the host
                can select you and set your base price for{' '}
                <strong className="text-[#51C8F5]">{bundle.auction.match_name}</strong>.
              </p>
              <a
                href={portalRegisterUrl}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2675F5] py-4 text-sm font-black uppercase tracking-wider text-white shadow-lg transition hover:bg-[#3985FF]"
              >
                Open Player Registration <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#9DB0CE]">
                  Captain Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 h-4 w-4 text-[#9DB0CE]" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full rounded-xl border border-white/15 bg-[#080F20] py-3 pl-10 pr-3 text-sm text-white focus:border-[#3985FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#9DB0CE]">
                  Mobile Number
                </label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-3 h-4 w-4 text-[#9DB0CE]" />
                  <input
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-white/15 bg-[#080F20] py-3 pl-10 pr-3 text-sm text-white focus:border-[#3985FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#9DB0CE]">
                  Select Your Team
                </label>
                <div className="space-y-2">
                  {bundle.teams.map((t, idx) => {
                    const taken = Boolean(t.captain_participant_id);
                    const selected = effectiveTeamId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={taken}
                        onClick={() => {
                          setTeamId(t.id);
                          setTeamDisplayName(t.name);
                        }}
                        className="flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition disabled:opacity-45"
                        style={{
                          borderColor: selected ? '#3985FF' : 'rgba(255,255,255,0.12)',
                          backgroundColor: selected ? 'rgba(38, 117, 245, 0.18)' : '#080F20',
                        }}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: t.color_hex }} />
                          <div>
                            <div className="text-sm font-bold text-white">
                              Team {idx + 1} – {t.name}
                            </div>
                            <div className="text-[11px] text-[#9DB0CE]">
                              Budget: {t.starting_budget} Cr
                            </div>
                          </div>
                        </div>
                        <span className="text-[11px] font-bold uppercase text-[#9DB0CE]">
                          {taken ? 'Taken' : selected ? 'Selected' : 'Available'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#9DB0CE]">
                  Team Name
                </label>
                <input
                  type="text"
                  readOnly
                  value={teamDisplayName || selectedTeamObj?.name || ''}
                  className="w-full rounded-xl border border-white/10 bg-[#080F20]/60 px-3.5 py-2.5 text-sm font-semibold text-[#51C8F5]"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || availableTeams.length === 0}
                className="w-full rounded-2xl bg-[#2675F5] py-4 text-sm font-black uppercase tracking-wider text-white shadow-lg transition hover:bg-[#3985FF] disabled:opacity-40"
              >
                {submitting ? 'Registering...' : 'Confirm Registration'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CaptainMobileRegisterPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#080F20] p-6 text-white">Loading Registration...</div>}>
      <CaptainMobileRegisterContent params={params} />
    </Suspense>
  );
}
