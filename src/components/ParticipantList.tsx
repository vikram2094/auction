'use client';

import React from 'react';
import { CheckCircle2, Circle, Crown, Shield, Users } from 'lucide-react';
import type { AuctionParticipant, Team } from '@/types/auction';

export function ParticipantList({
  participants,
  teams,
  isHost,
  onToggleReady,
  onAssignTeam,
}: {
  participants: AuctionParticipant[];
  teams: Team[];
  isHost: boolean;
  onToggleReady?: (participantId: string) => void;
  onAssignTeam?: (participantId: string, teamId: string | null, role: AuctionParticipant['role']) => void;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0d1117] p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-emerald-400" />
          <h3 className="font-display text-lg font-bold tracking-wide text-white">
            LOBBY PARTICIPANTS ({participants.length})
          </h3>
        </div>
        <span className="text-xs text-slate-400">
          {participants.filter((p) => p.is_ready).length} Ready
        </span>
      </div>

      {participants.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-slate-500">
          No participants joined yet. Share the room code or QR!
        </div>
      ) : (
        <div className="space-y-2.5">
          {participants.map((p) => {
            const team = teams.find((t) => t.id === p.team_id);
            return (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#141922] px-3.5 py-2.5 ring-1 ring-white/5"
              >
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleReady?.(p.id)}
                    className="text-emerald-400 transition hover:scale-110"
                    title={p.is_ready ? 'Ready' : 'Mark Ready'}
                  >
                    {p.is_ready ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    ) : (
                      <Circle className="h-5 w-5 text-slate-500" />
                    )}
                  </button>
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                      {p.display_name}
                      {p.role === 'host' && (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                          Host
                        </span>
                      )}
                      {p.role === 'captain' && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                          <Crown className="h-2.5 w-2.5" /> Captain
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {team ? (
                        <span className="inline-flex items-center gap-1">
                          <Shield className="h-3 w-3" style={{ color: team.color_hex }} />
                          {team.name}
                        </span>
                      ) : (
                        'Unassigned'
                      )}
                    </div>
                  </div>
                </div>

                {isHost && onAssignTeam && (
                  <div className="flex items-center gap-2">
                    <select
                      value={p.team_id ?? ''}
                      onChange={(e) =>
                        onAssignTeam(
                          p.id,
                          e.target.value || null,
                          e.target.value ? (p.role === 'host' ? 'host' : 'captain') : 'player'
                        )
                      }
                      className="rounded-lg border border-white/10 bg-[#0d1117] px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="">No Team</option>
                      {teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} (Captain)
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

