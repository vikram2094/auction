import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve(process.cwd(), '..', '.data');
const PROFILES_FILE = path.join(DATA_DIR, 'registered-players.json');
const STATS_FILE = path.join(DATA_DIR, 'match-stats.json');

async function readJsonArray<T>(filePath: string): Promise<T[]> {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeJsonArray<T>(filePath: string, data: T[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
}

export async function GET() {
  const [profiles, matchStats] = await Promise.all([
    readJsonArray(PROFILES_FILE),
    readJsonArray(STATS_FILE),
  ]);
  return NextResponse.json({ ok: true, profiles, matchStats });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (body.action === 'upsert_profile' && body.profile?.id) {
      const profiles = await readJsonArray<{ id: string }>(PROFILES_FILE);
      const idx = profiles.findIndex((p) => p.id === body.profile.id);
      if (idx >= 0) {
        profiles[idx] = body.profile;
      } else {
        profiles.unshift(body.profile);
      }
      await writeJsonArray(PROFILES_FILE, profiles);
      return NextResponse.json({ ok: true, profiles });
    }

    if (body.action === 'add_match_stat' && body.stat?.id) {
      const stats = await readJsonArray<{ id: string }>(STATS_FILE);
      if (!stats.some((s) => s.id === body.stat.id)) {
        stats.unshift(body.stat);
        await writeJsonArray(STATS_FILE, stats);
      }
      return NextResponse.json({ ok: true, matchStats: stats });
    }

    return NextResponse.json({ ok: false, error: 'Invalid action' }, { status: 400 });
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body' }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id')?.trim();
    if (!id) {
      return NextResponse.json({ ok: false, error: 'Missing player id' }, { status: 400 });
    }
    const profiles = await readJsonArray<{ id: string }>(PROFILES_FILE);
    const next = profiles.filter((p) => p.id !== id);
    await writeJsonArray(PROFILES_FILE, next);
    return NextResponse.json({ ok: true, profiles: next });
  } catch {
    return NextResponse.json({ ok: false, error: 'Failed to remove player' }, { status: 500 });
  }
}

