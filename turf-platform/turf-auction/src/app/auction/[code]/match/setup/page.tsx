'use client';

import React, { Suspense, use, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Play, Shield, Sparkles } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useAuctionStore } from '@/lib/store';
import { enrichTeams } from '@/lib/auction-engine';
import type { MatchFormat, TossDecision } from '@/types/match';

function MatchSetupContent({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const router = useRouter();
  const { getAuctionByCode, createMatchFromAuction, hydrated } = useAuctionStore();
  const bundle = getAuctionByCode(code);

  const teams = useMemo(() => (bundle ? enrichTeams(bundle) : []), [bundle]);

  const [matchName, setMatchName] = useState(bundle ? `${bundle.auction.match_name} — Match 1` : 'Turf Match 1');
  const [format, setFormat] = useState<MatchFormat>('Turf T10');
  const [overs, setOvers] = useState(10);
  const [playersPerTeam, setPlayersPerTeam] = useState(8);
  const [team1Id, setTeam1Id] = useState(teams[0]?.id ?? '');
  const [team2Id, setTeam2Id] = useState(teams[1]?.id ?? '');
  const [tossWinnerId, setTossWinnerId] = useState(teams[0]?.id ?? '');
  const [tossDecision, setTossDecision] = useState<TossDecision>('bat');

  const t1Id = team1Id || teams[0]?.id || '';
  const t2Id = team2Id || teams[1]?.id || '';
  const tossId = tossWinnerId || t1Id;

  const team1BatsFirst =
    (tossId === t1Id && tossDecision === 'bat') || (tossId === t2Id && tossDecision === 'bowl');
  const battingTeam = teams.find((t) => t.id === (team1BatsFirst ? t1Id : t2Id));
  const bowlingTeam = teams.find((t) => t.id === (team1BatsFirst ? t2Id : t1Id));

  const batSquad = battingTeam?.players.map((p) => p.player) ?? [];
  const bowlSquad = bowlingTeam?.players.map((p) => p.player) ?? [];

  const [strikerId, setStrikerId] = useState('');
  const [nonStrikerId, setNonStrikerId] = useState('');
  const [bowlerId, setBowlerId] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!hydrated) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="p-8" style={{ color: 'var(--text-muted)' }}>Loading match setup...</div>
      </div>
    );
  }

  if (!bundle || teams.length < 2) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="mx-auto max-w-lg p-8 text-center">
          <h1 className="font-display text-3xl font-bold">CANNOT START MATCH</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
            At least 2 auction teams are required to start live scoring.
          </p>
          <Link href="/" className="mt-4 inline-block underline" style={{ color: 'var(--color-primary)' }}>
            Back Home
          </Link>
        </div>
      </div>
    );
  }

  const effStriker = strikerId || batSquad[0]?.id || '';
  const effNonStriker = nonStrikerId || batSquad[1]?.id || batSquad[0]?.id || '';
  const effBowler = bowlerId || bowlSquad[0]?.id || '';

  const handleStartMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (t1Id === t2Id) {
      setError('Select two different teams.');
      return;
    }
    if (!effStriker || !effBowler) {
      setError('Both teams need at least 1 drafted player to begin scoring.');
      return;
    }
    if (batSquad.length >= 2 && effStriker === effNonStriker) {
      setError('Striker and Non-Striker must be different players.');
      return;
    }

    const res = await createMatchFromAuction(bundle.auction.room_code, {
      match_name: matchName,
      format,
      overs_per_innings: overs,
      players_per_team: playersPerTeam,
      team1_id: t1Id,
      team2_id: t2Id,
      toss_winner_team_id: tossId,
      toss_decision: tossDecision,
      opening_striker_id: effStriker,
      opening_non_striker_id: effNonStriker,
      opening_bowler_id: effBowler,
    });

    if (!res.ok) {
      setError(res.error || 'Could not start match.');
      return;
    }
    router.push(`/auction/${bundle.auction.room_code}/match`);
  };

  const inputStyle = {
    backgroundColor: 'var(--bg-elevated)',
    borderColor: 'var(--border-card)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        <Link
          href={`/auction/${bundle.auction.room_code}/results`}
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider hover:underline"
          style={{ color: 'var(--color-primary)' }}
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Auction Results
        </Link>

        <div className="mt-3 mb-6">
          <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--color-accent)' }}>
            Match Control Setup
          </span>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase">
            START MATCH &amp; LIVE SCORING
          </h1>
        </div>

        <form onSubmit={handleStartMatch} className="space-y-6">
          <div className="broadcast-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold uppercase" style={{ color: 'var(--color-primary)' }}>
              <Sparkles className="h-4 w-4" /> Match Format &amp; Overs
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Match Name</label>
                <input type="text" required value={matchName} onChange={(e) => setMatchName(e.target.value)} style={inputStyle} className="w-full rounded-xl border px-3.5 py-2.5 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Format</label>
                <select value={format} onChange={(e) => setFormat(e.target.value as MatchFormat)} style={inputStyle} className="w-full rounded-xl border px-3 py-2.5 text-sm">
                  <option value="Turf 6s">Turf 6s</option>
                  <option value="Box Cricket">Box Cricket</option>
                  <option value="Turf T10">Turf T10</option>
                  <option value="T20">T20</option>
                  <option value="Custom">Custom</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Overs Per Innings</label>
                <input type="number" min={1} max={50} value={overs} onChange={(e) => setOvers(Number(e.target.value))} style={inputStyle} className="w-full rounded-xl border px-3.5 py-2.5 font-mono text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Players Per Team</label>
                <input type="number" min={2} max={15} value={playersPerTeam} onChange={(e) => setPlayersPerTeam(Number(e.target.value))} style={inputStyle} className="w-full rounded-xl border px-3.5 py-2.5 font-mono text-sm" />
              </div>
            </div>
          </div>

          <div className="broadcast-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold uppercase" style={{ color: 'var(--color-accent)' }}>
              <Shield className="h-4 w-4" /> Teams &amp; Toss
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Team 1</label>
                <select value={t1Id} onChange={(e) => setTeam1Id(e.target.value)} style={inputStyle} className="w-full rounded-xl border px-3 py-2.5 text-sm">
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>{t.name} ({t.players.length} players)</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Team 2</label>
                <select value={t2Id} onChange={(e) => setTeam2Id(e.target.value)} style={inputStyle} className="w-full rounded-xl border px-3 py-2.5 text-sm">
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>{t.name} ({t.players.length} players)</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Toss Winner</label>
                <select value={tossId} onChange={(e) => setTossWinnerId(e.target.value)} style={inputStyle} className="w-full rounded-xl border px-3 py-2.5 text-sm">
                  {[t1Id, t2Id].map((id) => {
                    const t = teams.find((x) => x.id === id);
                    return t ? <option key={t.id} value={t.id}>{t.name}</option> : null;
                  })}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Toss Decision</label>
                <select value={tossDecision} onChange={(e) => setTossDecision(e.target.value as TossDecision)} style={inputStyle} className="w-full rounded-xl border px-3 py-2.5 text-sm">
                  <option value="bat">Bat First</option>
                  <option value="bowl">Bowl First</option>
                </select>
              </div>
            </div>

            <div className="grid gap-3 rounded-xl p-4 sm:grid-cols-2" style={{ backgroundColor: 'var(--bg-elevated)' }}>
              <div className="text-xs">
                <span style={{ color: 'var(--text-muted)' }}>Opening Batting:</span>{' '}
                <strong style={{ color: 'var(--color-primary)' }}>{battingTeam?.name}</strong>
              </div>
              <div className="text-xs">
                <span style={{ color: 'var(--text-muted)' }}>Opening Bowling:</span>{' '}
                <strong style={{ color: 'var(--color-accent)' }}>{bowlingTeam?.name}</strong>
              </div>
            </div>
          </div>

          <div className="broadcast-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold uppercase">Opening Lineup</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Striker</label>
                <select value={effStriker} onChange={(e) => setStrikerId(e.target.value)} style={inputStyle} className="w-full rounded-xl border px-3 py-2.5 text-sm">
                  {batSquad.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Non-Striker</label>
                <select value={effNonStriker} onChange={(e) => setNonStrikerId(e.target.value)} style={inputStyle} className="w-full rounded-xl border px-3 py-2.5 text-sm">
                  {batSquad.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Opening Bowler</label>
                <select value={effBowler} onChange={(e) => setBowlerId(e.target.value)} style={inputStyle} className="w-full rounded-xl border px-3 py-2.5 text-sm">
                  {bowlSquad.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base font-black uppercase tracking-wider text-white shadow-xl transition hover:opacity-90"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            <Play className="h-5 w-5" /> Confirm &amp; Start Live Match
          </button>
        </form>
      </main>
    </div>
  );
}

export default function MatchSetupPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen p-8">Loading match setup...</div>}>
      <MatchSetupContent params={params} />
    </Suspense>
  );
}

