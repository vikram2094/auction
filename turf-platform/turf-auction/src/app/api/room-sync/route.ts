import { NextRequest, NextResponse } from 'next/server';
import type { AuctionBundle } from '@/types/auction';
import { createInitialDemoAuctions } from '@/lib/demo-data';

// In-memory server room cache for Local Demo Mode cross-device Wi-Fi sync
const globalForRooms = globalThis as unknown as {
  __turfDemoRooms?: Record<string, AuctionBundle>;
};

function getRoomMap(): Record<string, AuctionBundle> {
  if (!globalForRooms.__turfDemoRooms) {
    globalForRooms.__turfDemoRooms = createInitialDemoAuctions();
  }
  return globalForRooms.__turfDemoRooms;
}

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code')?.trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ ok: false, error: 'Missing room code' }, { status: 400 });
  }
  const bundle = getRoomMap()[code] ?? null;
  return NextResponse.json({ ok: Boolean(bundle), bundle });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const map = getRoomMap();

    if (body.action === 'upsert_bundle' && body.bundle?.auction?.room_code) {
      const code = String(body.bundle.auction.room_code).toUpperCase();
      map[code] = body.bundle as AuctionBundle;
      return NextResponse.json({ ok: true });
    }

    if (body.action === 'register_captain') {
      const code = String(body.code || '').toUpperCase();
      const b = map[code];
      if (!b) return NextResponse.json({ ok: false, error: 'Room not found on host.' }, { status: 404 });
      const p = body.participant;
      if (!p) return NextResponse.json({ ok: false, error: 'Missing participant.' }, { status: 400 });

      const dup = b.participants.some(
        (existing) =>
          existing.id === p.id ||
          (existing.role !== 'host' &&
            (existing.display_name.toLowerCase() === String(p.display_name).toLowerCase() ||
              (existing.mobile && existing.mobile === p.mobile)))
      );
      if (!dup) {
        map[code] = {
          ...b,
          participants: [...b.participants, p],
        };
      }
      return NextResponse.json({ ok: true, bundle: map[code] });
    }

    if (body.action === 'place_bid') {
      const code = String(body.code || '').toUpperCase();
      const b = map[code];
      if (!b) return NextResponse.json({ ok: false, error: 'Room not found.' }, { status: 404 });
      map[code] = body.bundle as AuctionBundle;
      return NextResponse.json({ ok: true, bundle: map[code] });
    }

    return NextResponse.json({ ok: false, error: 'Invalid action' }, { status: 400 });
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
  }
}

