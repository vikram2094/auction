# PLAYER PORTAL (`players.yourdomain.com`)

**Purpose:** Player Registration, Cricket Profile Management, Match Performance Records, Analytics & Rankings ONLY.
Connects to the same Supabase backend (`../supabase/migrations/`) as **TURF AUCTION**, with zero auction bidding or auction management features.

## Environment Variables

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
NEXT_PUBLIC_AUCTION_APP_URL=https://auction.yourdomain.com
```

## Run & Deploy Independently

```bash
npm install
npm run dev   # http://localhost:3001
npm run build
```

