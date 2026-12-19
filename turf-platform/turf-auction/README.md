# TURF AUCTION (`auction.yourdomain.com`)

**Purpose:** Cricket Auction & Team Selection ONLY.
Connects to the shared Supabase backend (`../supabase/migrations/`) and imports verified players from **PLAYER PORTAL**.

## Environment Variables

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
NEXT_PUBLIC_PLAYER_PORTAL_URL=https://players.yourdomain.com
```

## Run & Deploy Independently

```bash
npm install
npm run dev   # http://localhost:3000
npm run build
```

