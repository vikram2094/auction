'use client';

import React, { useCallback, useMemo, useState } from 'react';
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
    user,
    startAuction,
    pauseAuction,
    resumeAuction,
    placeBid,
    finalizeCurrentPlayer,
    skipCurrentPlayer,
    reauctionUnsold,
    undoLastSale,
    endAuction,
  } = useAuctionStore();

  const bundle = getAuctionByCode(roomCode);
  const [tvMode, setTvMode] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [bidError, setBidError] = useState<string | null>(null);
  const [statusOverlay, setStatusOverlay] = useState<'sold' | 'unsold' | null>(null);
  const [finalizing, setFinalizing] = useState(false);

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
      setFinalizing(true);
      const willSell = !forceUnsold && Boolean(activeAp.highest_bidder_team_id) && activeAp.current_bid > 0;
      setStatusOverlay(willSell ? 'sold' : 'unsold');

      setTimeout(async () => {
        await finalizeCurrentPlayer(bundle.auction.room_code, forceUnsold);
        setStatusOverlay(null);
        setFinalizing(false);
      }, 1250);
    },
    [bundle, finalizing, activeAp, finalizeCurrentPlayer]
  );

  if (!bundle) {
    return (
      <div className="mx-auto max-w-lg p-8 text-center">
        <h2 className="font-display text-3xl font-bold text-white">AUCTION NOT FOUND</h2>
        <Link href="/" className="mt-4 inline-block text-sm text-emerald-400 underline">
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
          ? 'fixed inset-0 z-50 overflow-y-auto bg-[#07090d] p-4 sm:p-6'
          : 'mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6'
      }
    >
      {/* Top Broadcast Status Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0d1117] px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-500/30">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            {bundle.auction.status.toUpperCase()}
          </span>
          <div>
            <h1 className="font-display text-2xl font-extrabold uppercase tracking-wide text-white">
              {bundle.auction.match_name}
            </h1>
            <p className="font-mono text-[11px] text-slate-400">
              ROOM #{bundle.auction.room_code} • SOLD {soldCount} • QUEUED {queuedCount} • UNSOLD {unsoldCount}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/auction/${bundle.auction.room_code}/lobby`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
          >
            <Users className="h-3.5 w-3.5" /> Lobby
          </Link>
          <Link
            href={`/auction/${bundle.auction.room_code}/teams`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
          >
            <LayoutGrid className="h-3.5 w-3.5" /> Team Dashboards
          </Link>
          <button
            type="button"
            onClick={() => setTvMode((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/20"
          >
            <Monitor className="h-3.5 w-3.5" />
            {tvMode ? 'Standard View' : 'TV / Shared Screen'}
          </button>
        </div>
      </div>

      {/* Completed Banner */}
      {bundle.auction.status === 'completed' ? (
        <div className="rounded-3xl border border-emerald-500/35 bg-[#0d1117] p-8 text-center">
          <h2 className="font-display text-4xl font-extrabold uppercase text-white">
            AUCTION COMPLETED!
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            All players have been processed. Inspect squads, team ratings, and download the shareable image.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={`/auction/${bundle.auction.room_code}/results`}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-black uppercase text-slate-950"
            >
              View Final Results <ArrowRight className="h-4 w-4" />
            </Link>
            {isHost && unsoldCount > 0 && (
              <button
                type="button"
                onClick={() => reauctionUnsold(bundle.auction.room_code)}
                className="rounded-xl border border-sky-500/40 bg-sky-500/15 px-5 py-3 text-sm font-bold text-sky-300"
              >
                Re-auction {unsoldCount} Unsold Players
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Main Stage: Player Card + Timer + Bidding */}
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
              <div className="rounded-3xl border border-dashed border-white/15 bg-[#0d1117] p-12 text-center">
                <h3 className="font-display text-2xl font-bold text-white">
                  READY TO START AUCTION
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Host can start the auction from the controls below.
                </p>
              </div>
            )}

            {/* Team Selector for Bidding (useful in Shared Screen / Host / Everyone mode) */}
            {!tvMode && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0d1117] px-4 py-3">
                  <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                    <Shield className="h-4 w-4 text-emerald-400" />
                    Bidding For Team:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {bundle.teams.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTeamId(t.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                          activeTeam?.id === t.id
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-[#141922] text-slate-300 ring-1 ring-white/10 hover:bg-white/10'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: t.color_hex }}
                        />
                        {t.name}
                      </button>
                    ))}
                  </div>
                </div>

                {bidError && (
                  <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-300">
                    {bidError}
                  </div>
                )}

                {activeTeam && (
                  <BidButton
                    currentBid={activeAp?.current_bid ?? 0}
                    basePrice={activePlayer?.base_price ?? bundle.settings.base_price}
                    minIncrement={bundle.settings.bid_increment}
                    teamRemainingBudget={activeTeam.remaining_budget}
                    disabled={!canBidAsSelected}
                    disabledReason={disabledReason}
                    onBid={handlePlaceBid}
                    onPass={() => {}}
                  />
                )}
              </div>
            )}

            {isHost && (
              <HostControls
                status={bundle.auction.status}
                unsoldCount={unsoldCount}
                hasSales={bundle.team_players.length > 0}
                tvMode={tvMode}
                onToggleTvMode={() => setTvMode((v) => !v)}
                onStart={() => startAuction(bundle.auction.room_code)}
                onPause={() => pauseAuction(bundle.auction.room_code)}
                onResume={() => resumeAuction(bundle.auction.room_code)}
                onSkip={() => skipCurrentPlayer(bundle.auction.room_code)}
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

          {/* Right Sidebar: Purses & Bid History */}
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

