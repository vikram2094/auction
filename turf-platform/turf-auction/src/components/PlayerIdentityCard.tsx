'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Download, MapPin, Shield, Sparkles } from 'lucide-react';
import type { PlayerProfileRecord } from '../../../shared/database-types';
import { computeProfileOverallRating } from '@/lib/stats-helpers';

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function PlayerIdentityCard({
  profile,
  showShareButton = true,
  compact = false,
}: {
  profile: PlayerProfileRecord;
  showShareButton?: boolean;
  compact?: boolean;
}) {
  const overall = computeProfileOverallRating(profile);

  const handleDownloadCard = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bg = ctx.createLinearGradient(0, 0, 900, 540);
    bg.addColorStop(0, '#080F20');
    bg.addColorStop(0.55, '#101C35');
    bg.addColorStop(1, '#111D34');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 900, 540);

    ctx.strokeStyle = '#3985FF';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(18, 18, 864, 504, 28);
    ctx.stroke();

    ctx.fillStyle = '#35D3F2';
    ctx.fillRect(42, 42, 160, 6);

    ctx.fillStyle = '#35D3F2';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('TURF PLAYER PORTAL • DIGITAL IDENTITY CARD', 42, 76);

    ctx.fillStyle = '#2675F5';
    ctx.beginPath();
    ctx.roundRect(680, 48, 175, 42, 12);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(profile.player_id, 708, 77);

    ctx.fillStyle = '#172745';
    ctx.strokeStyle = '#35D3F2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(42, 115, 210, 250, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F4F7FC';
    ctx.font = 'bold 72px sans-serif';
    ctx.fillText(getInitials(profile.full_name || 'TP'), 96, 265);

    ctx.fillStyle = '#F4F7FC';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText((profile.full_name || 'Player').toUpperCase().slice(0, 22), 285, 165);

    ctx.fillStyle = '#35D3F2';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`${profile.playing_role.toUpperCase()}  •  ${profile.experience.toUpperCase()}`, 285, 205);

    ctx.fillStyle = '#9DB0CE';
    ctx.font = '20px sans-serif';
    ctx.fillText(`${profile.batting_style} Bat  |  ${profile.bowling_style}`, 285, 245);
    ctx.fillText(
      `Position: ${profile.preferred_position}${profile.city ? `  |  ${profile.city}` : ''}`,
      285,
      280
    );

    const ratings = [
      { label: 'OVR', val: overall != null ? `${overall}` : '—' },
      { label: 'BAT', val: profile.batting_rating != null ? `${profile.batting_rating}/10` : '—' },
      { label: 'BOWL', val: profile.bowling_rating != null ? `${profile.bowling_rating}/10` : '—' },
      { label: 'FIELD', val: profile.fielding_rating != null ? `${profile.fielding_rating}/10` : '—' },
    ];
    ratings.forEach((r, idx) => {
      const rx = 285 + idx * 145;
      const ry = 320;
      ctx.fillStyle = '#0B1528';
      ctx.strokeStyle = 'rgba(57, 133, 255, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(rx, ry, 130, 90, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#9DB0CE';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(r.label, rx + 18, ry + 30);

      ctx.fillStyle = idx === 0 ? '#35D3F2' : '#F4F7FC';
      ctx.font = 'bold 28px monospace';
      ctx.fillText(r.val, rx + 18, ry + 68);
    });

    ctx.fillStyle = '#9DB0CE';
    ctx.font = '15px sans-serif';
    ctx.fillText('YOUR GAME. YOUR IDENTITY.', 42, 492);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `turf-player-card-${profile.player_id}.png`;
    a.click();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      whileHover={{ y: -2 }}
      className="identity-card-surface relative overflow-hidden rounded-3xl p-5 text-[#F4F7FC] sm:p-6"
    >
      {/* Subtle electric blue & cyan lighting */}
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#3985FF]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-[#35D3F2]/15 blur-3xl" />

      {/* Header bar */}
      <div className="relative flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="h-4 w-4 shrink-0 text-[#35D3F2]" />
          <span className="truncate text-[11px] font-bold uppercase tracking-[0.2em] text-[#35D3F2]">
            Digital Cricket Identity
          </span>
        </div>
        <span className="shrink-0 rounded-lg bg-[#2675F5] px-3 py-1 font-mono text-xs font-black tracking-widest text-white shadow">
          {profile.player_id}
        </span>
      </div>

      {/* Main portrait + details */}
      <div className={`relative mt-5 flex flex-col gap-5 ${compact ? 'sm:flex-row' : 'md:flex-row'} items-center`}>
        {/* Portrait */}
        <div className="relative shrink-0">
          <div
            className={`relative flex items-center justify-center overflow-hidden rounded-2xl border-2 border-[#35D3F2]/60 bg-[#172745] font-display font-extrabold text-[#F4F7FC] shadow-xl ${compact ? 'h-28 w-28 text-3xl' : 'h-40 w-36 text-5xl sm:h-44 sm:w-40'
              }`}
          >
            {profile.profile_photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.profile_photo}
                alt={profile.full_name}
                className="h-full w-full object-cover"
              />
            ) : (
              getInitials(profile.full_name || 'TP')
            )}
          </div>

          {overall != null && (
            <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-xl border border-[#35D3F2] bg-[#080F20] px-3 py-0.5 font-mono text-xs font-black text-[#35D3F2] shadow-lg">
              OVR {overall}
            </div>
          )}
        </div>

        {/* Info — min-w-0 prevents any text overflow */}
        <div className="w-full min-w-0 flex-1 text-center md:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#3985FF]/20 px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-[#51C8F5] ring-1 ring-[#3985FF]/40">
              <Shield className="h-3.5 w-3.5" />
              {profile.playing_role}
            </span>
            <span className="rounded-full bg-white/10 px-3 py-0.5 text-xs font-semibold text-slate-200">
              {profile.experience}
            </span>
            {profile.wicketkeeping && (
              <span className="rounded-full bg-[#35D3F2]/20 px-3 py-0.5 text-xs font-bold text-[#35D3F2]">
                WK
              </span>
            )}
          </div>

          <h3
            className={`mt-2.5 break-words font-display font-extrabold uppercase leading-tight tracking-wide text-white ${compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'
              }`}
          >
            {profile.full_name || 'Player Name'}
          </h3>

          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#9DB0CE] md:justify-start">
            <span>{profile.batting_style} Bat</span>
            <span>•</span>
            <span>{profile.bowling_style}</span>
            {profile.city && (
              <>
                <span>•</span>
                <span className="inline-flex items-center gap-1 text-[#51C8F5]">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate max-w-[140px]">{profile.city}</span>
                </span>
              </>
            )}
          </div>

          {/* Skill Rating Bars — strictly constrained inside card */}
          <div className="mt-4 grid w-full grid-cols-3 gap-2">
            {[
              { label: 'BAT', val: profile.batting_rating, bar: 'bg-[#3985FF]' },
              { label: 'BOWL', val: profile.bowling_rating, bar: 'bg-[#35D3F2]' },
              { label: 'FIELD', val: profile.fielding_rating, bar: 'bg-[#51C8F5]' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="min-w-0 rounded-xl border border-white/10 bg-white/[0.05] p-2.5"
              >
                <div className="truncate text-[10px] font-bold uppercase tracking-wider text-[#9DB0CE]">
                  {stat.label}
                </div>
                <div className="mt-0.5 font-mono text-base font-black text-white sm:text-lg">
                  {stat.val != null ? `${stat.val}/10` : '—'}
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(stat.val ?? 0) * 10}%` }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                    className={`h-full rounded-full ${stat.bar}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer / Shareable Card Action */}
      {showShareButton && (
        <div className="relative mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3.5">
          <span className="text-[11px] font-medium uppercase tracking-widest text-[#9DB0CE]">
            Pos: <strong className="text-white">{profile.preferred_position}</strong>
          </span>
          <button
            type="button"
            onClick={handleDownloadCard}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2675F5] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow transition hover:bg-[#3985FF]"
          >
            <Download className="h-3.5 w-3.5" />
            Download Shareable Card
          </button>
        </div>
      )}
    </motion.div>
  );
}
