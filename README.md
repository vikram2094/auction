# TURF AUCTION — IPL-Style Cricket Team Auction Platform

**Tagline:** *BUILD YOUR TEAM. WIN THE MATCH.*

TURF AUCTION is a real-time, IPL-broadcast-inspired cricket player auction platform built for turf cricket friend groups to form balanced teams in **3–5 minutes**.

---

## Tech Stack

- **Framework:** Next.js (App Router) + React + TypeScript
- **Styling:** Tailwind CSS (dark broadcast UI with turf green & gold accents)
- **Backend & Realtime:** Supabase Auth, Supabase PostgreSQL (with RLS + atomic `FOR UPDATE` RPCs), and Supabase Realtime
- **Local Demo Mode:** Automatically activates when Supabase environment variables are absent, using realistic sample data (`TURF24` live-ready lobby, `CUP99` completed results) and `BroadcastChannel` for same-browser multi-tab testing. *(Note: Local Demo Mode does not sync across separate devices.)*

---

## Features Implemented

- **Landing Page (`/`):** Branding, Create/Join actions, quick room-code entry, How It Works, 3 Auction Modes overview, and Active/Previous Auctions.
- **Create Auction (`/create`):** Configurable match name, player count, 2–6 teams, custom team names, starting purse, base price, bid increment, countdown timer (5–20s), reset-timer-on-bid toggle, min/max squad sizes, selection order, rating method, and bidding mode.
- **Join Auction (`/join`, `/join/[code]`):** Room code entry, QR code & shareable invite link, duplicate participant prevention.
- **Lobby & Player Registration (`/auction/[code]/lobby`):** QR code invitation, participant ready status, host captain assignment, manual player add/edit/remove, configurable/optional ratings, and Instant Auto-Draft (Mode 3).
- **Live Auction Room (`/auction/[code]`):**
  - Broadcast player spotlight card with ratings, base price, current bid, leading team, and SOLD/UNSOLD stamp animations.
  - Server-synced countdown timer, `+10`, `+20`, `+50`, custom bid, and Pass controls.
  - Live bid history & team purse indicators.
  - Host Controls: Start, Pause, Resume, Skip, Mark Unsold, Re-auction Unsold, Undo Last Sale (with confirmation & audit log), End Auction, and **TV / Shared Screen Mode**.
- **Team Dashboards (`/auction/[code]/teams`):** Per-team squad, captain, spending, remaining purse, incomplete-squad warning, and team rating comparison bars.
- **Final Results (`/auction/[code]/results`):** Highest/lowest-priced players, unsold list, all team squads, and **Share Squads as Image (PNG)** canvas export.

---

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Supabase (Optional for Production Realtime)

Copy `.env.example` to `.env.local` and fill in your Supabase project credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

Run the SQL migration in `supabase/migrations/001_initial_schema.sql` inside your Supabase SQL Editor. It creates all 11 tables (`users`, `auctions`, `auction_settings`, `teams`, `auction_participants`, `players`, `player_ratings`, `auction_players`, `bids`, `team_players`, `auction_events`), indexes, Row Level Security (RLS) policies, Realtime publication, and atomic RPCs (`place_bid`, `finalize_player_sale`, `undo_last_sale`).

### 3. Run Development Server

```bash
npm run dev
```

Open `http://localhost:3000`.
