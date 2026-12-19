'use client';

import React from 'react';
import { Download, Trophy } from 'lucide-react';
import type { AuctionBundle, TeamWithSquad } from '@/types/auction';

export function ResultCard({
  bundle,
  teams,
}: {
  bundle: AuctionBundle;
  teams: TeamWithSquad[];
}) {
  const handleDownloadImage = () => {
    const width = 1200;
    const maxRows = Math.max(4, ...teams.map((t) => t.players.length));
    const height = 260 + maxRows * 38;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#080F20';
    ctx.fillRect(0, 0, width, height);

    const grad = ctx.createLinearGradient(0, 0, width, 0);
    grad.addColorStop(0, '#2675F5');
    grad.addColorStop(0.5, '#51C8F5');
    grad.addColorStop(1, '#2675F5');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, 10);

    ctx.fillStyle = '#51C8F5';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('TURF AUCTION • OFFICIAL SQUADS', 48, 56);

    ctx.fillStyle = '#F4F7FC';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText(bundle.auction.match_name.toUpperCase(), 48, 106);

    ctx.fillStyle = '#9DB0CE';
    ctx.font = '18px monospace';
    ctx.fillText(`ROOM #${bundle.auction.room_code}   •   ${teams.length} TEAMS`, 48, 140);

    const colGap = 24;
    const colWidth = (width - 96 - colGap * (teams.length - 1)) / Math.max(1, teams.length);

    teams.forEach((team, idx) => {
      const x = 48 + idx * (colWidth + colGap);
      const y = 175;
      const cardH = height - 220;

      ctx.fillStyle = '#111D34';
      ctx.strokeStyle = team.color_hex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, colWidth, cardH, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = team.color_hex;
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(team.name, x + 18, y + 40);

      ctx.fillStyle = '#51C8F5';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(`SPENT: ${team.total_spent} Cr  |  AVG: ${team.avg_rating || '-'}`, x + 18, y + 66);

      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.beginPath();
      ctx.moveTo(x + 18, y + 82);
      ctx.lineTo(x + colWidth - 18, y + 82);
      ctx.stroke();

      team.players.forEach((entry, pIdx) => {
        const py = y + 112 + pIdx * 34;
        ctx.fillStyle = '#F4F7FC';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText(`${pIdx + 1}. ${entry.player.name}`, x + 18, py);
        ctx.fillStyle = '#3985FF';
        ctx.font = 'bold 14px monospace';
        ctx.fillText(`${entry.team_player.purchase_price} Cr`, x + colWidth - 78, py);
      });
    });

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `turf-auction-${bundle.auction.room_code}.png`;
    a.click();
  };

  return (
    <div className="broadcast-stage rounded-3xl p-6 text-[#F4F7FC] shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2675F5]/25 text-[#51C8F5] ring-1 ring-[#3985FF]/40">
            <Trophy className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-[#35D3F2]">
              Official Matchday Squads
            </div>
            <h2 className="font-display text-3xl font-extrabold tracking-wide text-white">
              {bundle.auction.match_name}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadImage}
          className="inline-flex items-center gap-2 rounded-xl bg-[#2675F5] px-5 py-2.5 text-sm font-black text-white shadow-lg transition hover:bg-[#3985FF]"
        >
          <Download className="h-4 w-4" />
          Share Squads as Image (PNG)
        </button>
      </div>
    </div>
  );
}
