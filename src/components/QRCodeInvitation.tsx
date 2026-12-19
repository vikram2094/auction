'use client';

import React, { useState, useSyncExternalStore } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Share2 } from 'lucide-react';

const emptySubscribe = () => () => { };

export function QRCodeInvitation({ roomCode, matchName }: { roomCode: string; matchName: string }) {
  const origin = useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => ''
  );
  const [copied, setCopied] = useState(false);

  const joinUrl = origin ? `${origin}/join/${roomCode}` : `/join/${roomCode}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0d1117] p-5">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg font-bold tracking-wide text-white">INVITE FRIENDS</h3>
          <p className="text-xs text-slate-400">Scan QR or share room code to join {matchName}</p>
        </div>
        <Share2 className="h-4 w-4 text-emerald-400" />
      </div>

      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <div className="rounded-xl bg-white p-3 shadow-lg">
          <QRCodeSVG value={joinUrl} size={112} level="M" />
        </div>

        <div className="flex-1 space-y-3 text-center sm:text-left">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Room Code</div>
            <div className="font-mono text-3xl font-black tracking-[0.2em] text-amber-400">{roomCode}</div>
          </div>

          <button
            type="button"
            onClick={copyLink}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/20"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Invite Link Copied!' : 'Copy Invite Link'}
          </button>
        </div>
      </div>
    </div>
  );
}

