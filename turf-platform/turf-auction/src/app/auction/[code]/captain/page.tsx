'use client';

import React, { Suspense, use, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  Gavel,
  Radio,
  Shield,
  SkipForward,
  WifiOff,
} from 'lucide-react';
import { useAuctionStore } from '@/lib/store';
import { enrichPlayers, enrichTeams } from '@/lib/auction-engine';
import { CountdownTimer } from '@/components/CountdownTimer';
import { getInitials } from '@/components/PlayerProfile';

const emptySubscribe = () => () => {};

function CaptainMobileContent({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const searchParams = useSearchParams();
  const captainIdParam = searchParams.get('captainId') ?? '';
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const {
    getAuctionByCode,
    syncRoomFromServer,
    hydrated,
    isOnline,
    isDemoMode,
    user,
    placeBid,
    searchPublicPlayerProfiles,
  } = useAuctionStore();

  useEffect(() => {
    syncRoomFromServer(code);
    const id = setInterval(() => {
      syncRoomFromServer(code);
    }, 1200);
    return () => clearInterval(id);
  }, [code, syncRoomFromServer]);

  const bundle = getAuctionByCode(code);
  const [demoCaptainId, setDemoCaptainId] = useState<string>('');
  const [customAmount, setCustomAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [passedPlayerId, setPassedPlayerId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ playerId: string; type: 'ok' | 'err' | 'outbid'; text: string } | null>(null);
  const prevHighestTeamRef = useRef<string | null>(null);

  const enrichedPlayers = useMemo(() => (bundle ? enrichPlayers(bundle) : []), [bundle]);
  const enrichedTeams = useMemo(() => (bundle ? enrichTeams(bundle) : []), [bundle]);
  const publicProfiles = searchPublicPlayerProfiles('');
  const profileMap = new Map(publicProfiles.map((p) => [p.id, p]));

  const captainParticipants = useMemo(() => {
    if (!bundle) return [];
    return bundle.participants.filter(
      (p) => (p.role === 'captain' || p.role === 'host') && Boolean(p.team_id)
    );
  }, [bundle]);

  const savedCaptainId = useSyncExternalStore(
    emptySubscribe,
    () => {
      try {
        return sessionStorage.getItem(`turf_captain_pid_${code.toUpperCase()}`) ?? '';
      } catch {
        return '';
      }
    },
    () => ''
  );

  const activeCaptain = useMemo(() => {
    if (!bundle) return null;
    if (isDemoMode && demoCaptainId) {
      const selected = captainParticipants.find((p) => p.id === demoCaptainId);
      if (selected) return selected;
    }
    const targetId = captainIdParam || savedCaptainId;
    if (targetId) {
      const matchById = captainParticipants.find((p) => p.id === targetId);
      if (matchById) return matchById;
    }
    if (user) {
      const matchByUser = captainParticipants.find((p) => p.user_id === user.id);
      if (matchByUser) return matchByUser;
    }
    return captainParticipants[0] ?? null;
  }, [bundle, captainIdParam, captainParticipants, demoCaptainId, isDemoMode, savedCaptainId, user]);

  const myTeam = useMemo(() => {
    if (!activeCaptain?.team_id) return null;
    return enrichedTeams.find((t) => t.id === activeCaptain.team_id) ?? null;
  }, [activeCaptain, enrichedTeams]);

  const activeAp = useMemo(() => {
    if (!bundle?.auction.current_auction_player_id) return null;
    return bundle.auction_players.find((ap) => ap.id === bundle.auction.current_auction_player_id) ?? null;
  }, [bundle]);

  const activePlayer = useMemo(() => {
    if (!activeAp) return null;
    return enrichedPlayers.find((p) => p.id === activeAp.player_id) ?? null;
  }, [activeAp, enrichedPlayers]);

  const highestTeam = useMemo(() => {
    if (!bundle || !activeAp?.highest_bidder_team_id) return null;
    return bundle.teams.find((t) => t.id === activeAp.highest_bidder_team_id) ?? null;
  }, [bundle, activeAp]);

  const isHighestBidder = Boolean(myTeam && activeAp?.highest_bidder_team_id === myTeam.id && (activeAp?.current_bid ?? 0) > 0);

  // Detect outbid notification in real time
  useEffect(() => {
    const curLeader = activeAp?.highest_bidder_team_id ?? null;
    const prevLeader = prevHighestTeamRef.current;
    if (myTeam && prevLeader === myTeam.id && curLeader && curLeader !== myTeam.id) {
      const newTeamName = bundle?.teams.find((t) => t.id === curLeader)?.name ?? 'Another team';
      setTimeout(() => {
        setFeedback({
          playerId: activeAp?.id ?? '',
          type: 'outbid',
          text: `OUTBID! ${newTeamName} bid ${activeAp?.current_bid ?? 0} Cr!`,
        });
      }, 0);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([50, 40, 50]);
      }
    }
    prevHighestTeamRef.current = curLeader;
  }, [activeAp?.current_bid, activeAp?.highest_bidder_team_id, activeAp?.id, bundle?.teams, myTeam]);

  if (!mounted || !hydrated) {
    return <div className="min-h-screen bg-[#080F20] p-6 text-[#F4F7FC]">Connecting to auction...</div>;
  }

  if (!bundle) {
    return (
      <div className="min-h-screen bg-[#080F20] p-8 text-center text-[#F4F7FC]">
        <h1 className="font-display text-3xl font-bold">ROOM NOT FOUND</h1>
        <Link href="/join" className="mt-4 inline-block text-sm text-[#3985FF] underline">
          Join Another Room
        </Link>
      </div>
    );
  }

  if (!activeCaptain || !myTeam) {
    return (
      <div className="min-h-screen bg-[#080F20] p-6 text-[#F4F7FC] flex flex-col items-center justify-center text-center">
        <Shield className="h-12 w-12 text-[#3985FF]" />
        <h1 className="mt-3 font-display text-3xl font-bold uppercase">CAPTAIN NOT ASSIGNED</h1>
        <p className="mt-2 max-w-sm text-sm text-[#9DB0CE]">
          Ask the auction host to assign you as captain of a team in the Lobby.
        </p>
        <Link
          href={`/auction/${bundle.auction.room_code}/lobby`}
          className="mt-6 rounded-xl bg-[#2675F5] px-5 py-3 text-xs font-black uppercase text-white"
        >
          Open Lobby
        </Link>
      </div>
    );
  }

  const portalProfile = activePlayer?.player_profile_id
    ? profileMap.get(activePlayer.player_profile_id)
    : null;

  const currentBid = activeAp?.current_bid ?? 0;
  const basePrice = activePlayer?.base_price ?? 0;
  const minInc = bundle.settings.bid_increment;
  const nextMinBid = currentBid === 0 ? basePrice : currentBid + minInc;
  const isPassed = Boolean(activeAp && passedPlayerId === activeAp.id);
  const isPaused = bundle.auction.status === 'paused';
  const isLive = bundle.auction.status === 'live';

  const latestCompleted = [...bundle.auction_players]
    .filter((ap) => ap.status === 'sold' || ap.status === 'unsold')
    .sort((a, b) => (b.sold_at || '').localeCompare(a.sold_at || ''))[0];

  const handleBid = async (amount: number) => {
    if (!isLive || !activeAp || submitting) return;
    setFeedback(null);
    setSubmitting(true);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(35);
    }
    const res = await placeBid(bundle.auction.room_code, myTeam.id, activeCaptain.id, amount);
    setSubmitting(false);
    if (!res.ok) {
      setFeedback({ playerId: activeAp.id, type: 'err', text: res.error || 'Bid rejected.' });
    } else {
      setFeedback({ playerId: activeAp.id, type: 'ok', text: `Bid placed: ${amount} Cr!` });
    }
  };

  const quickButtons = currentBid === 0 ? [0, 10, 20, 50] : [10, 20, 50];

  return (
    <div className="min-h-screen bg-[#080F20] text-[#F4F7FC] pb-8">
      {/* TOP SECTION: Auction & Captain Team Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#080F20]/95 px-4 py-3 backdrop-blur-xl">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-[10px] font-bold uppercase tracking-widest text-[#9DB0CE]">
              {bundle.auction.match_name} • #{bundle.auction.room_code}
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: myTeam.color_hex }} />
              <span className="truncate font-display text-xl font-extrabold uppercase">
                {myTeam.name}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                isOnline ? 'bg-[#35D3F2]/15 text-[#35D3F2]' : 'bg-red-500/20 text-red-400'
              }`}
            >
              {isOnline ? <Radio className="h-3 w-3 animate-pulse" /> : <WifiOff className="h-3 w-3" />}
              {isOnline ? 'LIVE' : 'OFFLINE'}
            </span>
          </div>
        </div>

        {/* Team Budget & Squad Count */}
        <div className="mx-auto mt-2.5 grid max-w-lg grid-cols-2 gap-2">
          <div className="rounded-xl bg-[#111D34] px-3 py-2 border border-white/10">
            <div className="text-[10px] font-bold uppercase text-[#9DB0CE]">Remaining Budget</div>
            <div className="font-mono text-lg font-black text-[#51C8F5]">
              {myTeam.remaining_budget} Cr
            </div>
          </div>
          <div className="rounded-xl bg-[#111D34] px-3 py-2 border border-white/10">
            <div className="text-[10px] font-bold uppercase text-[#9DB0CE]">Players Purchased</div>
            <div className="font-mono text-lg font-black text-white">
              {myTeam.players.length} / {bundle.settings.max_squad_size}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg space-y-4 px-4 pt-4">
        {/* Countdown Timer */}
        <CountdownTimer
          roundEndsAt={bundle.auction.round_ends_at}
          totalSeconds={bundle.settings.timer_seconds}
          isPaused={isPaused}
          pausedRemainingMs={bundle.auction.paused_remaining_ms}
        />

        {/* CURRENT PLAYER SECTION */}
        {activePlayer && activeAp ? (
          <div className="rounded-3xl border border-[#3985FF]/35 bg-[#111D34] p-4 shadow-xl">
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#35D3F2]/50 bg-[#172745] font-display text-2xl font-black text-white">
                {activePlayer.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={activePlayer.avatar_url} alt={activePlayer.name} className="h-full w-full object-cover" />
                ) : (
                  getInitials(activePlayer.name)
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  {portalProfile && (
                    <span className="rounded bg-[#2675F5] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      {portalProfile.player_id}
                    </span>
                  )}
                  <span className="text-xs font-bold uppercase text-[#51C8F5]">
                    {activePlayer.playing_style}
                  </span>
                  {activePlayer.rating?.overall != null && (
                    <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      OVR {activePlayer.rating.overall}
                    </span>
                  )}
                </div>

                <h2 className="mt-1 truncate font-display text-2xl font-extrabold uppercase text-white">
                  {activePlayer.name}
                </h2>
                <p className="font-mono text-xs text-[#9DB0CE]">Base Price: {basePrice} Cr</p>
              </div>
            </div>

            {/* LIVE BID SECTION */}
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-[#080F20] p-3.5 border border-white/10">
              <div>
                <div className="text-[10px] font-bold uppercase text-[#9DB0CE]">
                  {currentBid > 0 ? 'Current Highest Bid' : 'Opening Bid'}
                </div>
                <div className="font-mono text-3xl font-black text-[#51C8F5]">
                  {currentBid > 0 ? currentBid : basePrice} <span className="text-xs">Cr</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase text-[#9DB0CE]">Leading Team</div>
                <div className="mt-1 font-display text-xl font-bold text-white">
                  {highestTeam ? highestTeam.name : 'No Bids Yet'}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-white/10 bg-[#111D34] p-8 text-center">
            <h2 className="font-display text-2xl font-bold uppercase">
              {bundle.auction.status === 'completed' ? 'AUCTION COMPLETED' : 'WAITING FOR HOST TO START'}
            </h2>
            {latestCompleted && (
              <p className="mt-2 text-xs text-[#9DB0CE]">
                Last result: {bundle.players.find((p) => p.id === latestCompleted.player_id)?.name} —{' '}
                {latestCompleted.status.toUpperCase()}
                {latestCompleted.sold_price ? ` (${latestCompleted.sold_price} Cr)` : ''}
              </p>
            )}
          </div>
        )}

        {/* STATUS BANNERS */}
        {isHighestBidder && (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#35D3F2] bg-[#35D3F2]/15 p-3 text-sm font-black uppercase text-[#35D3F2]">
            <Crown className="h-5 w-5" />
            YOU ARE HIGHEST BIDDER ({currentBid} Cr)
          </div>
        )}

        {feedback && feedback.playerId === activeAp?.id && (
          <div
            className={`flex items-center gap-2 rounded-2xl border p-3 text-xs font-bold ${
              feedback.type === 'ok'
                ? 'border-[#35D3F2]/40 bg-[#35D3F2]/10 text-[#35D3F2]'
                : 'border-red-500/40 bg-red-500/15 text-red-300'
            }`}
          >
            {feedback.type === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
            <span>{feedback.text}</span>
          </div>
        )}

        {isPaused && (
          <div className="rounded-2xl border border-white/15 bg-[#111D34] p-3 text-center text-xs font-bold uppercase text-[#9DB0CE]">
            Auction Paused by Host — Bidding Temporarily Disabled
          </div>
        )}

        {/* LARGE MOBILE BIDDING CONTROLS */}
        {activeAp && (
          <div className="space-y-3 rounded-3xl border border-white/10 bg-[#111D34] p-4">
            <div className="grid grid-cols-2 gap-3">
              {quickButtons.map((inc) => {
                const target = currentBid === 0 ? basePrice + inc : currentBid + Math.max(inc, minInc);
                const insufficient = target > myTeam.remaining_budget;
                const disabled = !isLive || submitting || isHighestBidder || insufficient || isPassed;
                return (
                  <button
                    key={inc}
                    type="button"
                    disabled={disabled}
                    onClick={() => handleBid(target)}
                    className="flex flex-col items-center justify-center rounded-2xl py-4 font-mono transition active:scale-95 disabled:opacity-40"
                    style={{
                      backgroundColor: isHighestBidder ? '#35D3F2' : '#2675F5',
                      color: isHighestBidder ? '#080F20' : '#FFFFFF',
                    }}
                  >
                    <span className="flex items-center gap-1.5 text-lg font-black">
                      <Gavel className="h-4 w-4" />
                      {submitting ? '...' : inc === 0 ? 'OPEN' : `BID +${inc}`}
                    </span>
                    <span className="text-xs font-bold opacity-90">
                      {insufficient ? 'Insufficient Budget' : `${target} Cr`}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                disabled={!isLive || isHighestBidder}
                onClick={() => setPassedPlayerId(activeAp.id)}
                className="flex flex-col items-center justify-center rounded-2xl border border-white/15 bg-[#080F20] py-4 text-sm font-black uppercase text-[#9DB0CE] active:scale-95 disabled:opacity-40"
              >
                <SkipForward className="h-5 w-5" />
                <span>{isPassed ? 'PASSED' : 'PASS'}</span>
              </button>
            </div>

            {/* Custom Bid */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const val = parseInt(customAmount, 10);
                if (!Number.isFinite(val)) return;
                handleBid(val);
                setCustomAmount('');
              }}
              className="flex gap-2 pt-1"
            >
              <input
                type="number"
                min={nextMinBid}
                max={myTeam.remaining_budget}
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                placeholder={`Custom Bid (min ${nextMinBid} Cr)`}
                disabled={!isLive || isHighestBidder || isPassed}
                className="flex-1 rounded-xl border border-white/15 bg-[#080F20] px-3.5 py-3 font-mono text-sm text-white placeholder-[#9DB0CE] focus:border-[#3985FF] focus:outline-none disabled:opacity-40"
              />
              <button
                type="submit"
                disabled={!isLive || !customAmount || isHighestBidder || submitting}
                className="rounded-xl bg-[#2675F5] px-5 py-3 text-xs font-black uppercase text-white disabled:opacity-40"
              >
                BID
              </button>
            </form>
          </div>
        )}

        {/* Demo Mode Captain Switcher for multi-device/tab testing */}
        {isDemoMode && captainParticipants.length > 1 && (
          <div className="rounded-2xl border border-white/10 bg-[#111D34] p-3.5">
            <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-[#9DB0CE]">
              Demo Captain Switcher (Test Multiple Phones in Tabs)
            </div>
            <div className="flex flex-wrap gap-2">
              {captainParticipants.map((cp) => {
                const t = bundle.teams.find((x) => x.id === cp.team_id);
                return (
                  <button
                    key={cp.id}
                    type="button"
                    onClick={() => setDemoCaptainId(cp.id)}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-bold"
                    style={{
                      backgroundColor: activeCaptain.id === cp.id ? '#2675F5' : '#080F20',
                      color: '#FFFFFF',
                    }}
                  >
                    {cp.display_name} ({t?.short_name})
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function CaptainMobilePage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#080F20] p-6 text-white">Loading Captain Console...</div>}>
      <CaptainMobileContent params={params} />
    </Suspense>
  );
}
