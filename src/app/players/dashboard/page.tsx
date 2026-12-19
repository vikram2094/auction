'use client';

import React from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  Trophy,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { PlayerPortalNavbar } from '@/components/players/PlayerPortalNavbar';
import { PlayerRegistrationCard } from '@/components/players/PlayerRegistrationCard';
import { useAuctionStore } from '@/lib/store';

export default function PlayerDashboardPage() {
  const { getMyPlayerProfile, registrations, auctions, hydrated } = useAuctionStore();
  const profile = getMyPlayerProfile();

  const auctionById = new Map(
    Object.values(auctions).map((b) => [b.auction.id, b])
  );

  const myRegs = profile
    ? registrations.filter((r) => r.player_profile_id === profile.id)
    : [];

  return (
    <div className="min-h-screen flex flex-col">
      <PlayerPortalNavbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              Player Portal
            </span>
            <h1 className="mt-1 font-display text-4xl font-extrabold uppercase text-white">
              PLAYER DASHBOARD
            </h1>
          </div>
          {profile && (
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/players/profile"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold uppercase text-white hover:bg-white/10"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit Profile
              </Link>
              <Link
                href="/players/auctions"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-black uppercase text-slate-950 hover:bg-amber-400"
              >
                <Trophy className="h-3.5 w-3.5" /> Join an Auction
              </Link>
            </div>
          )}
        </div>

        {!hydrated ? (
          <div className="text-slate-400">Loading dashboard...</div>
        ) : !profile ? (
          <div className="rounded-3xl border border-dashed border-white/15 bg-[#0d1117] p-10 text-center space-y-4">
            <h2 className="font-display text-3xl font-bold text-white">
              NO PLAYER PROFILE YET
            </h2>
            <p className="mx-auto max-w-md text-sm text-slate-400">
              Register your cricket profile once to receive your unique Player ID and join TURF
              AUCTION rooms.
            </p>
            <Link
              href="/players/register"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-black uppercase text-slate-950"
            >
              <UserPlus className="h-4 w-4" /> Register as a Player
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <PlayerRegistrationCard profile={profile} showPrivate />
            </div>

            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-2xl border border-white/10 bg-[#0d1117] p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-2xl font-bold uppercase text-white">
                    MY REGISTERED AUCTIONS ({myRegs.length})
                  </h2>
                  <Link
                    href="/players/auctions"
                    className="text-xs font-bold text-amber-400 hover:underline"
                  >
                    + Join New
                  </Link>
                </div>

                {myRegs.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-slate-500">
                    You have not requested or joined any auctions yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {myRegs.map((reg) => {
                      const bundle = auctionById.get(reg.auction_id);
                      if (!bundle) return null;
                      const badge =
                        reg.approval_status === 'approved'
                          ? {
                              cls: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
                              icon: CheckCircle2,
                              label: 'Approved',
                            }
                          : reg.approval_status === 'rejected'
                            ? {
                                cls: 'bg-red-500/15 text-red-300 ring-red-500/30',
                                icon: XCircle,
                                label: 'Rejected',
                              }
                            : {
                                cls: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
                                icon: Clock,
                                label: 'Pending Approval',
                              };
                      const BadgeIcon = badge.icon;

                      return (
                        <div
                          key={reg.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#141922] p-3.5 ring-1 ring-white/5"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold text-amber-400">
                                #{bundle.auction.room_code}
                              </span>
                              <span className="font-semibold text-white">
                                {bundle.auction.match_name}
                              </span>
                            </div>
                            <div className="mt-1 text-[11px] text-slate-400">
                              Auction Status: <strong className="uppercase">{bundle.auction.status}</strong>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${badge.cls}`}
                            >
                              <BadgeIcon className="h-3 w-3" />
                              {badge.label}
                            </span>

                            {reg.approval_status === 'approved' && (
                              <Link
                                href={
                                  bundle.auction.status === 'completed'
                                    ? `/auction/${bundle.auction.room_code}/results`
                                    : bundle.auction.status === 'live'
                                      ? `/auction/${bundle.auction.room_code}`
                                      : `/auction/${bundle.auction.room_code}/lobby`
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-black text-slate-950"
                              >
                                Open <ExternalLink className="h-3 w-3" />
                              </Link>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

