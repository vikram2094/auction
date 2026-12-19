'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, LayoutGrid, Monitor, Radio, Shield, Users } from 'lucide-react';
import { useAuctionStore } from '@/lib/store';
import { enrichPlayers, enrichTeams } from '@/lib/auction-engine';
import { PlayerCard } from '@/components/PlayerCard';
import { CountdownTimer } from '@/components/CountdownTimer';
import { BidButton } from '@/components/BidButton';
import { BidHistory } from '@/components/BidHistory';
import { BudgetIndicator } from '@/components/BudgetIndicator';
import { HostControls } from '@/components/HostControls';

export function AuctionRoom({ roomCode }: { roomCode: string }) {
  const router = useRouter();
  const {
    getAuctionByCode,
    syncRoomFromServer,
    user,
    startAuction,
    pauseAuction,
    resumeAuction,
    placeBid,
    finalizeCurrentPlayer,
    skipCurrentPlayer,
    changeCurrentPlayer,
    reauctionUnsold,
    undoLastSale,
    endAuction,
  } = useAuctionStore();

  const bundle = getAuctionByCode(roomCode);

  useEffect(() => {
    syncRoomFromServer(roomCode);
    const id = setInterval(() => {
      syncRoomFromServer(roomCode);
    }, 1200);
    return () => clearInterval(id);
  }, [roomCode, syncRoomFromServer]);
  const [tvMode, setTvMode] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [bidError, setBidError] = useState<string | null>(null);
  const [statusOverlay, setStatusOverlay] = useState<'sold' | 'unsold' | null>(null);
  const [finalizing, setFinalizing] = useState(false);
  const finalizingApIdRef = useRef<string | null>(null);

  const enrichedPlayers = useMemo(() => (bundle ? enrichPlayers(bundle) : []), [bundle]);
  const enrichedTeams = useMemo(() => (bundle ? enrichTeams(bundle) : []), [bundle]);

  const currentParticipant = useMemo(() => {
    if (!bundle || !user) return null;
    return (
      bundle.participants.find((p) => p.user_id === user.id) ||
      bundle.participants.find((p) => p.role === 'host') ||
      bundle.participants[0] ||
      null
    );
  }, [bundle, user]);

  const effectiveTeamId =
    selectedTeamId || currentParticipant?.team_id || bundle?.teams[0]?.id || '';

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

  const activeBids = useMemo(() => {
    if (!bundle || !activeAp) return [];
    return bundle.bids.filter((b) => b.auction_player_id === activeAp.id);
  }, [bundle, activeAp]);

  const handleFinalize = useCallback(
    async (forceUnsold = false) => {
      if (!bundle || finalizing || !activeAp) return;
      if (finalizingApIdRef.current === activeAp.id) return;
      finalizingApIdRef.current = activeAp.id;
      setFinalizing(true);
      const willSell = !forceUnsold && Boolean(activeAp.highest_bidder_team_id) && activeAp.current_bid > 0;
      setStatusOverlay(willSell ? 'sold' : 'unsold');

      setTimeout(async () => {
        try {
          await finalizeCurrentPlayer(bundle.auction.room_code, forceUnsold);
        } finally {
          setStatusOverlay(null);
          setFinalizing(false);
          finalizingApIdRef.current = null;
        }
      }, 1250);
    },
    [bundle, finalizing, activeAp, finalizeCurrentPlayer]
  );

  if (!bundle) {
    return (
      <div className="mx-auto max-w-lg p-8 text-center">
        <h2 className="font-display text-3xl font-bold">AUCTION NOT FOUND</h2>
        <Link href="/" className="mt-4 inline-block text-sm underline" style={{ color: 'var(--color-primary)' }}>
          Return Home
        </Link>
      </div>
    );
  }

  const isHost =
    bundle.auction.host_user_id === user?.id ||
    currentParticipant?.role === 'host' ||
    bundle.auction.room_code === 'TURF24';

  const activeTeam = bundle.teams.find((t) => t.id === effectiveTeamId) ?? bundle.teams[0];
  const unsoldCount = bundle.auction_players.filter(
    (ap) => ap.status === 'unsold' || ap.status === 'skipped'
  ).length;
  const queuedCount = bundle.auction_players.filter((ap) => ap.status === 'queued').length;
  const soldCount = bundle.auction_players.filter((ap) => ap.status === 'sold').length;

  const canBidAsSelected =
    bundle.auction.status === 'live' &&
    Boolean(activeAp) &&
    !finalizing &&
    (bundle.auction.bidding_mode === 'everyone' ||
      currentParticipant?.role === 'captain' ||
      currentParticipant?.role === 'host');

  const disabledReason =
    bundle.auction.status !== 'live'
      ? `Auction is ${bundle.auction.status}.`
      : bundle.auction.bidding_mode === 'captain' &&
          currentParticipant?.role !== 'captain' &&
          currentParticipant?.role !== 'host'
        ? 'Only team captains can place bids in Captain Mode.'
        : undefined;

  const handlePlaceBid = async (amount: number) => {
    if (!activeTeam || !currentParticipant) return;
    setBidError(null);
    const res = await placeBid(bundle.auction.room_code, activeTeam.id, currentParticipant.id, amount);
    if (!res.ok) {
      setBidError(res.error || 'Bid rejected.');
    }
  };

  return (
    <div
      className={
        tvMode
          ? 'fixed inset-0 z-50 overflow-y-auto bg-[#080F20] p-4 text-[#F4F7FC] sm:p-6'
          : 'mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6'
      }
    >
      {/* Broadcast Scoreboard Header */}
      <div className="broadcast-card mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="flex items-center gap-3">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider"
            style={{ backgroundColor: 'rgba(53, 211, 242, 0.16)', color: 'var(--color-accent)' }}
          >
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            {bundle.auction.status.toUpperCase()}
          </span>
          <div>
            <h1 className="font-display text-2xl font-extrabold uppercase tracking-wide">
              {bundle.auction.match_name}
            </h1>
            <p className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
              ROOM #{bundle.auction.room_code} • SOLD {soldCount} • QUEUED {queuedCount} • UNSOLD {unsoldCount}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/auction/${bundle.auction.room_code}/lobby`}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition hover:opacity-80"
            style={{ borderColor: 'var(--border-card)', backgroundColor: 'var(--bg-elevated)' }}
          >
            <Users className="h-3.5 w-3.5" /> Lobby
          </Link>
          <Link
            href={`/auction/${bundle.auction.room_code}/teams`}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition hover:opacity-80"
            style={{ borderColor: 'var(--border-card)', backgroundColor: 'var(--bg-elevated)' }}
          >
            <LayoutGrid className="h-3.5 w-3.5" /> Team Dashboards
          </Link>
          <Link
            href={`/auction/${bundle.auction.room_code}/captain`}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition hover:opacity-80"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--color-accent)' }}
          >
            📱 Captain Mobile
          </Link>
          <button
            type="button"
            onClick={() => setTvMode((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-white transition hover:opacity-90"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            <Monitor className="h-3.5 w-3.5" />
            {tvMode ? 'Standard View' : 'TV / Projector Mode'}
          </button>
        </div>
      </div>

      {bundle.auction.status === 'completed' ? (
        <div className="broadcast-card rounded-3xl p-8 text-center">
          <h2 className="font-display text-4xl font-extrabold uppercase">AUCTION COMPLETED!</h2>
          <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
            All players have been processed. Inspect squads, team ratings, and download the shareable image.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={`/auction/${bundle.auction.room_code}/results`}
              className="inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-black uppercase text-white"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              View Final Results <ArrowRight className="h-4 w-4" />
            </Link>
            {isHost && unsoldCount > 0 && (
              <button
                type="button"
                onClick={() => reauctionUnsold(bundle.auction.room_code)}
                className="rounded-xl border px-5 py-3 text-sm font-bold"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--color-primary)' }}
              >
                Re-auction {unsoldCount} Unsold Players
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <CountdownTimer
              roundEndsAt={bundle.auction.round_ends_at}
              totalSeconds={bundle.settings.timer_seconds}
              isPaused={bundle.auction.status === 'paused'}
              pausedRemainingMs={bundle.auction.paused_remaining_ms}
              onExpire={() => {
                if (bundle.auction.status === 'live' && activeAp) {
                  handleFinalize(false);
                }
              }}
            />

            {activePlayer && activeAp ? (
              <PlayerCard
                player={activePlayer}
                currentBid={activeAp.current_bid}
                highestTeam={highestTeam}
                statusOverlay={statusOverlay}
                tvMode={tvMode}
              />
            ) : (
              <div className="broadcast-card rounded-3xl p-12 text-center">
                <h3 className="font-display text-2xl font-bold">READY TO START AUCTION</h3>
                <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
                  Host can start the auction from the controls below.
                </p>
              </div>
            )}

            {isHost && (
              <HostControls
                status={bundle.auction.status}
                unsoldCount={unsoldCount}
                hasSales={bundle.team_players.length > 0}
                tvMode={tvMode}
                availablePlayers={bundle.auction_players
                  .filter((ap) => ap.status === 'queued' || ap.status === 'unsold')
                  .map((ap) => ({
                    auctionPlayerId: ap.id,
                    name: bundle.players.find((p) => p.id === ap.player_id)?.name ?? 'Player',
                  }))}
                onToggleTvMode={() => setTvMode((v) => !v)}
                onStart={() => startAuction(bundle.auction.room_code)}
                onPause={() => pauseAuction(bundle.auction.room_code)}
                onResume={() => resumeAuction(bundle.auction.room_code)}
                onSkip={() => skipCurrentPlayer(bundle.auction.room_code)}
                onChangePlayer={(apId) => changeCurrentPlayer(bundle.auction.room_code, apId)}
                onMarkUnsold={() => handleFinalize(true)}
                onReauctionUnsold={() => reauctionUnsold(bundle.auction.room_code)}
                onUndoLastSale={() => undoLastSale(bundle.auction.room_code)}
                onEndAuction={async () => {
                  await endAuction(bundle.auction.room_code);
                  router.push(`/auction/${bundle.auction.room_code}/results`);
                }}
              />
            )}
          </div>

          <div className="space-y-5 lg:col-span-4">
            <BudgetIndicator
              teams={enrichedTeams}
              minSquadSize={bundle.settings.min_squad_size}
              maxSquadSize={bundle.settings.max_squad_size}
              highestTeamId={activeAp?.highest_bidder_team_id}
            />
            <BidHistory
              bids={activeBids}
              teams={bundle.teams}
              participants={bundle.participants}
            />
          </div>
        </div>
      )}
    </div>
  );
}
