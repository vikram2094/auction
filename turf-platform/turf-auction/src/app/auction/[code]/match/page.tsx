'use client';

import React, { Suspense, use, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeftRight,
  CheckCircle2,
  Eye,
  MessageSquarePlus,
  Play,
  ShieldCheck,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { LiveScoreboard } from '@/components/LiveScoreboard';
import { useAuctionStore } from '@/lib/store';
import { enrichTeams } from '@/lib/auction-engine';
import type { ExtraType, MatchAccessRole, WicketType } from '@/types/match';

function LiveScoringContent({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const {
    getAuctionByCode,
    getMatchByCode,
    hydrated,
    user,
    recordDelivery,
    undoLastDelivery,
    deleteScoringEvent,
    selectNextBowler,
    swapStrike,
    startSecondInnings,
    endInningsEarly,
    addManualCommentary,
    setMatchScorerRole,
    confirmMatchResult,
  } = useAuctionStore();

  const auction = getAuctionByCode(code);
  const matchBundle = getMatchByCode(code);
  const teams = useMemo(() => (auction ? enrichTeams(auction) : []), [auction]);

  const [roleOverride, setRoleOverride] = useState<MatchAccessRole>('host');
  const [selectedExtra, setSelectedExtra] = useState<ExtraType | null>(null);
  const [extraRuns, setExtraRuns] = useState(0);
  const [wicketOpen, setWicketOpen] = useState(false);
  const [wicketType, setWicketType] = useState<WicketType>('Caught');
  const [outgoingId, setOutgoingId] = useState('');
  const [incomingId, setIncomingId] = useState('');
  const [manualComm, setManualComm] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [inn2Striker, setInn2Striker] = useState('');
  const [inn2NonStriker, setInn2NonStriker] = useState('');
  const [inn2Bowler, setInn2Bowler] = useState('');
  const [scorerName, setScorerName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmedMsg, setConfirmedMsg] = useState<string | null>(null);

  if (!hydrated) {
    return <div className="p-8" style={{ color: 'var(--text-muted)' }}>Loading live scoring...</div>;
  }

  if (!auction || !matchBundle) {
    return (
      <div className="mx-auto max-w-lg p-8 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold">MATCH NOT STARTED</h1>
        <Link
          href={`/auction/${code}/match/setup`}
          className="inline-block rounded-xl px-5 py-2.5 text-xs font-black uppercase text-white"
          style={{ backgroundColor: 'var(--color-primary)' }}
        >
          Go to Match Setup
        </Link>
      </div>
    );
  }

  const { match, innings, events, batting_stats, scorers } = matchBundle;
  const curInn = innings.find((i) => i.innings_number === match.current_innings_number) ?? innings[0];
  const batTeam = teams.find((t) => t.id === curInn?.batting_team_id);
  const bowlTeam = teams.find((t) => t.id === curInn?.bowling_team_id);
  const batSquad = batTeam?.players.map((p) => p.player) ?? [];
  const bowlSquad = bowlTeam?.players.map((p) => p.player) ?? [];

  const outPlayerIds = new Set(
    batting_stats.filter((b) => curInn && b.innings_id === curInn.id && b.is_out).map((b) => b.player_id)
  );
  const availableIncoming = batSquad.filter(
    (p) =>
      !outPlayerIds.has(p.id) &&
      p.id !== curInn?.striker_player_id &&
      p.id !== curInn?.non_striker_player_id
  );

  // 2nd innings squads (swapped from 1st innings)
  const inn2BatTeam = bowlTeam;
  const inn2BowlTeam = batTeam;
  const inn2BatSquad = inn2BatTeam?.players.map((p) => p.player) ?? [];
  const inn2BowlSquad = inn2BowlTeam?.players.map((p) => p.player) ?? [];

  const canScore = roleOverride === 'host' || roleOverride === 'scorer';
  const isHost = roleOverride === 'host';

  const handleRunClick = async (runs: number) => {
    setError(null);
    const res = await recordDelivery(auction.auction.room_code, {
      runs_off_bat: selectedExtra === 'bye' || selectedExtra === 'legbye' || selectedExtra === 'wide' || selectedExtra === 'penalty' ? 0 : runs,
      extra_type: selectedExtra,
      extra_runs:
        selectedExtra === 'bye' || selectedExtra === 'legbye' || selectedExtra === 'wide' || selectedExtra === 'penalty'
          ? runs + extraRuns
          : extraRuns,
    });
    if (!res.ok) setError(res.error || 'Could not record delivery.');
    setSelectedExtra(null);
    setExtraRuns(0);
  };

  const handleWicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const outId = outgoingId || curInn?.striker_player_id || '';
    const incId = incomingId || availableIncoming[0]?.id || null;
    const res = await recordDelivery(auction.auction.room_code, {
      runs_off_bat: 0,
      extra_type: selectedExtra,
      extra_runs: extraRuns,
      is_wicket: true,
      wicket_type: wicketType,
      outgoing_player_id: outId,
      incoming_player_id: incId,
    });
    if (!res.ok) {
      setError(res.error || 'Could not record wicket.');
      return;
    }
    setWicketOpen(false);
    setSelectedExtra(null);
    setExtraRuns(0);
  };

  const inputStyle = {
    backgroundColor: 'var(--bg-elevated)',
    borderColor: 'var(--border-card)',
    color: 'var(--text-primary)',
  };

  const activeInnEvents = events
    .filter((e) => curInn && e.innings_id === curInn.id && !e.is_deleted)
    .slice(-8)
    .reverse();

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 space-y-6">
      {/* Top Action & Role Bar */}
      <div className="broadcast-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Access Mode ({user?.display_name ?? 'User'}):
          </span>
          {(['host', 'scorer', 'viewer'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleOverride(r)}
              className="rounded-lg px-2.5 py-1 font-bold uppercase transition"
              style={
                roleOverride === r
                  ? { backgroundColor: 'var(--color-primary)', color: '#FFFFFF' }
                  : { backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)' }
              }
            >
              {r}
            </button>
          ))}
        </div>

        <Link
          href={`/auction/${auction.auction.room_code}/match/live`}
          className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold uppercase"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--color-accent)' }}
        >
          <Eye className="h-3.5 w-3.5" /> Read-Only / TV View
        </Link>
      </div>

      <LiveScoreboard auction={auction} matchBundle={matchBundle} />

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-400">
          {error}
        </div>
      )}

      {/* 2ND INNINGS SETUP */}
      {match.status === 'innings_break' && canScore && (
        <div className="broadcast-card rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-2xl font-bold uppercase" style={{ color: 'var(--color-accent)' }}>
            INNINGS BREAK — START 2ND INNINGS (TARGET: {(curInn?.total_runs ?? 0) + 1})
          </h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <select value={inn2Striker || inn2BatSquad[0]?.id || ''} onChange={(e) => setInn2Striker(e.target.value)} style={inputStyle} className="rounded-xl border px-3 py-2 text-sm">
              {inn2BatSquad.map((p) => <option key={p.id} value={p.id}>Striker: {p.name}</option>)}
            </select>
            <select value={inn2NonStriker || inn2BatSquad[1]?.id || inn2BatSquad[0]?.id || ''} onChange={(e) => setInn2NonStriker(e.target.value)} style={inputStyle} className="rounded-xl border px-3 py-2 text-sm">
              {inn2BatSquad.map((p) => <option key={p.id} value={p.id}>Non-Striker: {p.name}</option>)}
            </select>
            <select value={inn2Bowler || inn2BowlSquad[0]?.id || ''} onChange={(e) => setInn2Bowler(e.target.value)} style={inputStyle} className="rounded-xl border px-3 py-2 text-sm">
              {inn2BowlSquad.map((p) => <option key={p.id} value={p.id}>Bowler: {p.name}</option>)}
            </select>
          </div>
          <button
            type="button"
            onClick={() =>
              startSecondInnings(
                auction.auction.room_code,
                inn2Striker || inn2BatSquad[0]?.id || '',
                inn2NonStriker || inn2BatSquad[1]?.id || inn2BatSquad[0]?.id || '',
                inn2Bowler || inn2BowlSquad[0]?.id || ''
              )
            }
            className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-black uppercase text-white"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            <Play className="h-4 w-4" /> Start 2nd Innings
          </button>
        </div>
      )}

      {/* CONFIRM RESULT & SYNC TO PLAYER PORTAL */}
      {match.status === 'completed' && isHost && (
        <div className="broadcast-card rounded-2xl p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-2xl font-bold uppercase">CONFIRM &amp; PUBLISH MATCH RESULT</h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Confirming saves the official result and pushes verified player stats to Player Portal.
              </p>
            </div>
            <button
              type="button"
              disabled={match.results_confirmed}
              onClick={async () => {
                const res = await confirmMatchResult(auction.auction.room_code);
                if (res.ok) setConfirmedMsg('Match result confirmed and verified stats synced to Player Portal!');
              }}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-black uppercase text-white disabled:opacity-50"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              <CheckCircle2 className="h-4 w-4" />
              {match.results_confirmed ? 'Result Confirmed ✓' : 'Confirm Match Result'}
            </button>
          </div>
          {confirmedMsg && (
            <p className="text-xs font-semibold" style={{ color: 'var(--color-accent)' }}>{confirmedMsg}</p>
          )}
        </div>
      )}

      {/* END-OF-OVER NEXT BOWLER PROMPT */}
      {match.status === 'live' && curInn?.needs_next_bowler && canScore && (
        <div className="broadcast-card rounded-2xl border-2 border-[#51C8F5] p-5 space-y-3">
          <h3 className="font-display text-xl font-bold uppercase" style={{ color: 'var(--color-accent)' }}>
            OVER COMPLETE — SELECT NEXT BOWLER
          </h3>
          <div className="flex flex-wrap gap-2">
            {bowlSquad.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectNextBowler(auction.auction.room_code, p.id)}
                className="rounded-xl px-4 py-2 text-xs font-bold text-white transition hover:opacity-90"
                style={{ backgroundColor: 'var(--color-primary)' }}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* SCORING CONTROLS */}
      {match.status === 'live' && canScore && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="broadcast-card rounded-2xl p-5 space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold uppercase">BALL-BY-BALL SCORING</h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => swapStrike(auction.auction.room_code)}
                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold"
                  style={{ borderColor: 'var(--border-card)' }}
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" /> Swap Strike
                </button>
                {isHost && (
                  <button
                    type="button"
                    onClick={() => endInningsEarly(auction.auction.room_code)}
                    className="rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-xs font-bold text-red-400"
                  >
                    End Innings
                  </button>
                )}
              </div>
            </div>

            {/* Extras Selector */}
            <div className="flex flex-wrap gap-2">
              {(['wide', 'noball', 'bye', 'legbye', 'penalty'] as const).map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setSelectedExtra((prev) => (prev === ex ? null : ex))}
                  className="rounded-xl border px-3.5 py-2 text-xs font-bold uppercase transition"
                  style={
                    selectedExtra === ex
                      ? { backgroundColor: 'var(--color-accent)', color: '#080F20', borderColor: 'var(--color-accent)' }
                      : { backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-card)' }
                  }
                >
                  {ex === 'noball' ? 'No Ball' : ex === 'legbye' ? 'Leg Bye' : ex}
                </button>
              ))}
            </div>

            {/* Large Run Buttons 0..6 */}
            <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-7">
              {[0, 1, 2, 3, 4, 5, 6].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleRunClick(r)}
                  className="rounded-2xl py-4 font-mono text-2xl font-black text-white shadow transition active:scale-95"
                  style={{
                    backgroundColor: r === 4 || r === 6 ? 'var(--color-primary)' : 'var(--bg-elevated)',
                    color: r === 4 || r === 6 ? '#FFFFFF' : 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {r}
                </button>
              ))}
            </div>

            {/* Wicket & Undo */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setOutgoingId(curInn?.striker_player_id ?? '');
                  setIncomingId(availableIncoming[0]?.id ?? '');
                  setWicketOpen(true);
                }}
                className="rounded-2xl bg-red-600 py-3.5 text-sm font-black uppercase tracking-wider text-white transition hover:bg-red-500"
              >
                WICKET
              </button>

              <button
                type="button"
                onClick={() => undoLastDelivery(auction.auction.room_code)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border py-3.5 text-sm font-bold uppercase transition"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--color-primary)' }}
              >
                <Undo2 className="h-4 w-4" /> Undo Last Ball
              </button>
            </div>
          </div>

          {/* Manual Commentary + Scoring Corrections + Scorer Permissions */}
          <div className="space-y-5 lg:col-span-5">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!manualComm.trim()) return;
                await addManualCommentary(auction.auction.room_code, manualComm);
                setManualComm('');
              }}
              className="broadcast-card rounded-2xl p-4 space-y-2.5"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase" style={{ color: 'var(--color-accent)' }}>
                <MessageSquarePlus className="h-4 w-4" /> Add Manual Commentary
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={manualComm}
                  onChange={(e) => setManualComm(e.target.value)}
                  placeholder="e.g. Great fielding save at cover!"
                  style={inputStyle}
                  className="flex-1 rounded-xl border px-3 py-2 text-xs focus:outline-none"
                />
                <button type="submit" className="rounded-xl px-4 py-2 text-xs font-bold text-white" style={{ backgroundColor: 'var(--color-primary)' }}>
                  Post
                </button>
              </div>
            </form>

            {isHost && (
              <div className="broadcast-card rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase" style={{ color: 'var(--color-primary)' }}>
                  <ShieldCheck className="h-4 w-4" /> Scoring Corrections &amp; Permissions
                </div>

                {activeInnEvents.length > 0 && (
                  <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                    {activeInnEvents.map((ev) => (
                      <div key={ev.id} className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[11px]" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                        <span className="font-mono">
                          #{ev.sequence_no} • {ev.runs_off_bat}r {ev.extra_type ? `(${ev.extra_type})` : ''} {ev.is_wicket ? 'WICKET' : ''}
                        </span>
                        {confirmDeleteId === ev.id ? (
                          <div className="flex gap-1">
                            <button type="button" onClick={() => setConfirmDeleteId(null)} className="px-1.5 py-0.5 text-[10px]">Cancel</button>
                            <button
                              type="button"
                              onClick={() => {
                                deleteScoringEvent(auction.auction.room_code, ev.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white"
                            >
                              Confirm
                            </button>
                          </div>
                        ) : (
                          <button type="button" onClick={() => setConfirmDeleteId(ev.id)} className="text-red-400 hover:text-red-300">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={scorerName}
                    onChange={(e) => setScorerName(e.target.value)}
                    placeholder="Add Scorer Name"
                    style={inputStyle}
                    className="flex-1 rounded-lg border px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!scorerName.trim()) return;
                      setMatchScorerRole(auction.auction.room_code, scorerName, 'scorer');
                      setScorerName('');
                    }}
                    className="rounded-lg px-3 py-1.5 text-xs font-bold text-white"
                    style={{ backgroundColor: 'var(--color-primary)' }}
                  >
                    Grant Scorer
                  </button>
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Authorized: {scorers.map((s) => `${s.display_name} (${s.role})`).join(', ')}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* WICKET MODAL */}
      {wicketOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form onSubmit={handleWicketSubmit} className="broadcast-card w-full max-w-md rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold uppercase text-red-400">RECORD WICKET</h3>
              <button type="button" onClick={() => setWicketOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Outgoing Batsman</label>
              <select value={outgoingId} onChange={(e) => setOutgoingId(e.target.value)} style={inputStyle} className="w-full rounded-xl border px-3 py-2 text-sm">
                {[curInn?.striker_player_id, curInn?.non_striker_player_id].filter(Boolean).map((id) => {
                  const p = batSquad.find((x) => x.id === id);
                  return p ? <option key={p.id} value={p.id}>{p.name}</option> : null;
                })}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Wicket Type</label>
              <select value={wicketType} onChange={(e) => setWicketType(e.target.value as WicketType)} style={inputStyle} className="w-full rounded-xl border px-3 py-2 text-sm">
                {(['Bowled', 'Caught', 'LBW', 'Run Out', 'Stumped', 'Hit Wicket'] as const).map((wt) => (
                  <option key={wt} value={wt}>{wt}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>New Incoming Batsman</label>
              <select value={incomingId} onChange={(e) => setIncomingId(e.target.value)} style={inputStyle} className="w-full rounded-xl border px-3 py-2 text-sm">
                {availableIncoming.length === 0 ? (
                  <option value="">All Out / No batters left</option>
                ) : (
                  availableIncoming.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)
                )}
              </select>
            </div>

            <button type="submit" className="w-full rounded-xl bg-red-600 py-3 text-xs font-black uppercase text-white hover:bg-red-500">
              Confirm Wicket
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function LiveScoringPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <Suspense fallback={<div className="p-8">Loading match scoring...</div>}>
        <LiveScoringContent params={params} />
      </Suspense>
    </div>
  );
}

