'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppUser,
  AuctionBundle,
  AuctionPlayerRegistration,
  CreateAuctionInput,
  ParticipantRole,
  PlayerProfileRecord,
  PlayingStyle,
  PublicPlayerProfile,
  RegisterPlayerProfileInput,
} from '@/types/auction';
import { getSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase/client';
import {
  buildSamplePlayers,
  computeOverall,
  createInitialDemoAuctions,
  createInitialDemoProfiles,
  createInitialDemoRegistrations,
  generatePlayerId,
  TEAM_PALETTE,
} from '@/lib/demo-data';
import {
  generateRoomCode,
  orderAuctionPlayers,
  runAutoTeamSelection,
  uid,
  validateBid,
} from '@/lib/auction-engine';

const STORAGE_KEY = 'turf_auction_demo_store_v1';
const PROFILES_STORAGE_KEY = 'turf_auction_player_profiles_v1';
const REGISTRATIONS_STORAGE_KEY = 'turf_auction_player_regs_v1';
const USER_STORAGE_KEY = 'turf_auction_user_v1';
const CHANNEL_NAME = 'turf_auction_sync';

export interface ActionResult {
  ok: boolean;
  error?: string;
  roomCode?: string;
  playerId?: string;
  outcome?: 'sold' | 'unsold';
  teamId?: string;
  price?: number;
}

interface AuctionStoreContextValue {
  isDemoMode: boolean;
  user: AppUser | null;
  auctions: Record<string, AuctionBundle>;
  hydrated: boolean;
  // Auth
  loginDemo: (displayName: string, email?: string) => void;
  signInWithSupabase: (email: string, password: string) => Promise<ActionResult>;
  signUpWithSupabase: (email: string, password: string, displayName: string) => Promise<ActionResult>;
  logout: () => Promise<void>;
  // Auction lifecycle
  getAuctionByCode: (code: string) => AuctionBundle | null;
  createAuction: (input: CreateAuctionInput) => Promise<ActionResult>;
  joinAuction: (code: string, displayName: string, asRole?: ParticipantRole) => Promise<ActionResult>;
  toggleReady: (code: string, participantId: string) => Promise<ActionResult>;
  updateParticipantTeam: (code: string, participantId: string, teamId: string | null, role?: ParticipantRole) => Promise<ActionResult>;
  // Player management
  addPlayer: (
    code: string,
    player: {
      name: string;
      playing_style: PlayingStyle;
      is_wicketkeeper: boolean;
      base_price: number;
      batting?: number | null;
      bowling?: number | null;
      fielding?: number | null;
      wicketkeeping?: number | null;
      overall?: number | null;
      rating_source?: 'host' | 'self';
    }
  ) => Promise<ActionResult>;
  updatePlayer: (
    code: string,
    playerId: string,
    updates: {
      name?: string;
      playing_style?: PlayingStyle;
      is_wicketkeeper?: boolean;
      base_price?: number;
      batting?: number | null;
      bowling?: number | null;
      fielding?: number | null;
      wicketkeeping?: number | null;
      overall?: number | null;
      rating_source?: 'host' | 'self';
    }
  ) => Promise<ActionResult>;
  removePlayer: (code: string, playerId: string) => Promise<ActionResult>;
  // Live auction actions
  startAuction: (code: string) => Promise<ActionResult>;
  pauseAuction: (code: string) => Promise<ActionResult>;
  resumeAuction: (code: string) => Promise<ActionResult>;
  placeBid: (code: string, teamId: string, participantId: string, amount: number) => Promise<ActionResult>;
  finalizeCurrentPlayer: (code: string, forceUnsold?: boolean) => Promise<ActionResult>;
  skipCurrentPlayer: (code: string) => Promise<ActionResult>;
  reauctionUnsold: (code: string) => Promise<ActionResult>;
  undoLastSale: (code: string) => Promise<ActionResult>;
  endAuction: (code: string) => Promise<ActionResult>;
  runAutoDraft: (code: string) => Promise<ActionResult>;
  resetDemoData: () => void;
  // Player Registration Portal
  playerProfiles: PlayerProfileRecord[];
  registrations: AuctionPlayerRegistration[];
  getMyPlayerProfile: () => PlayerProfileRecord | null;
  registerPlayerProfile: (input: RegisterPlayerProfileInput) => Promise<ActionResult>;
  updatePlayerProfile: (profileId: string, updates: Partial<RegisterPlayerProfileInput>) => Promise<ActionResult>;
  searchPublicPlayerProfiles: (query: string) => PublicPlayerProfile[];
  requestJoinAuctionWithProfile: (roomCode: string) => Promise<ActionResult>;
  approveRegistration: (registrationId: string) => Promise<ActionResult>;
  rejectRegistration: (registrationId: string) => Promise<ActionResult>;
  importRegisteredPlayers: (roomCode: string, profileIds: string[]) => Promise<ActionResult>;
}

const AuctionStoreContext = createContext<AuctionStoreContextValue | null>(null);

export function AuctionStoreProvider({ children }: { children: React.ReactNode }) {
  const isDemoMode = !isSupabaseConfigured();
  const [auctions, setAuctions] = useState<Record<string, AuctionBundle>>({});
  const [playerProfiles, setPlayerProfiles] = useState<PlayerProfileRecord[]>([]);
  const [registrations, setRegistrations] = useState<AuctionPlayerRegistration[]>([]);
  const [user, setUser] = useState<AppUser | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const channelRef = useRef<BroadcastChannel | null>(null);

  // Hydrate initial state
  useEffect(() => {
    const hydrate = () => {
      try {
        const savedUser = localStorage.getItem(USER_STORAGE_KEY);
        if (savedUser) {
          setUser(JSON.parse(savedUser));
        } else {
          const defaultUser: AppUser = {
            id: 'demo-user-host',
            display_name: 'You (Host)',
            email: 'host@turfauction.local',
            is_demo: true,
          };
          setUser(defaultUser);
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(defaultUser));
        }

        const savedAuctions = localStorage.getItem(STORAGE_KEY);
        if (savedAuctions) {
          setAuctions(JSON.parse(savedAuctions));
        } else {
          const initial = createInitialDemoAuctions();
          setAuctions(initial);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        }

        const savedProfiles = localStorage.getItem(PROFILES_STORAGE_KEY);
        if (savedProfiles) {
          setPlayerProfiles(JSON.parse(savedProfiles));
        } else {
          const initProfiles = createInitialDemoProfiles();
          setPlayerProfiles(initProfiles);
          localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(initProfiles));
        }

        const savedRegs = localStorage.getItem(REGISTRATIONS_STORAGE_KEY);
        if (savedRegs) {
          setRegistrations(JSON.parse(savedRegs));
        } else {
          const initRegs = createInitialDemoRegistrations();
          setRegistrations(initRegs);
          localStorage.setItem(REGISTRATIONS_STORAGE_KEY, JSON.stringify(initRegs));
        }
      } catch {
        setAuctions(createInitialDemoAuctions());
        setPlayerProfiles(createInitialDemoProfiles());
        setRegistrations(createInitialDemoRegistrations());
      } finally {
        setHydrated(true);
      }
    };

    const timer = setTimeout(hydrate, 0);

    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.onmessage = (ev) => {
        if (ev.data?.type === 'SYNC_AUCTIONS' && ev.data.payload) {
          setAuctions(ev.data.payload);
        } else if (ev.data?.type === 'SYNC_PROFILES' && ev.data.payload) {
          setPlayerProfiles(ev.data.payload);
        } else if (ev.data?.type === 'SYNC_REGISTRATIONS' && ev.data.payload) {
          setRegistrations(ev.data.payload);
        }
      };
      channelRef.current = ch;
      return () => {
        clearTimeout(timer);
        ch.close();
      };
    }
    return () => clearTimeout(timer);
  }, []);

  // Supabase auth listener when configured
  useEffect(() => {
    const sb = getSupabaseBrowserClient();
    if (!sb) return;
    sb.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUser({
          id: data.user.id,
          email: data.user.email,
          display_name: (data.user.user_metadata?.display_name as string) || data.user.email?.split('@')[0] || 'Player',
          is_demo: false,
        });
      }
    });
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email,
          display_name:
            (session.user.user_metadata?.display_name as string) || session.user.email?.split('@')[0] || 'Player',
          is_demo: false,
        });
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const commitAuctions = useCallback((updater: (prev: Record<string, AuctionBundle>) => Record<string, AuctionBundle>) => {
    setAuctions((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        channelRef.current?.postMessage({ type: 'SYNC_AUCTIONS', payload: next });
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const loginDemo = useCallback((displayName: string, email?: string) => {
    const nextUser: AppUser = {
      id: uid('user'),
      display_name: displayName.trim() || 'Turf Player',
      email: email || null,
      is_demo: true,
    };
    setUser(nextUser);
    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    } catch {
      // ignore
    }
  }, []);

  const signInWithSupabase = useCallback(async (email: string, password: string): Promise<ActionResult> => {
    const sb = getSupabaseBrowserClient();
    if (!sb) return { ok: false, error: 'Supabase not configured; use Demo Login.' };
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }, []);

  const signUpWithSupabase = useCallback(
    async (email: string, password: string, displayName: string): Promise<ActionResult> => {
      const sb = getSupabaseBrowserClient();
      if (!sb) return { ok: false, error: 'Supabase not configured; use Demo Login.' };
      const { error } = await sb.auth.signUp({
        email,
        password,
        options: { data: { display_name: displayName } },
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    },
    []
  );

  const logout = useCallback(async () => {
    const sb = getSupabaseBrowserClient();
    if (sb) await sb.auth.signOut();
    setUser(null);
    try {
      localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const getAuctionByCode = useCallback(
    (code: string) => {
      const normalized = code.trim().toUpperCase();
      return auctions[normalized] ?? null;
    },
    [auctions]
  );

  const createAuction = useCallback(
    async (input: CreateAuctionInput): Promise<ActionResult> => {
      const now = new Date().toISOString();
      const code = generateRoomCode();
      const auctionId = uid('auc');
      const hostUserId = user?.id ?? uid('user');
      const hostPartId = uid('part');

      const teams = Array.from({ length: input.team_count }).map((_, i) => {
        const palette = TEAM_PALETTE[i % TEAM_PALETTE.length];
        const name = input.team_names[i]?.trim() || palette.name;
        const short_name = name
          .split(/\s+/)
          .map((w) => w[0])
          .join('')
          .toUpperCase()
          .slice(0, 3) || palette.short;
        return {
          id: uid('team'),
          auction_id: auctionId,
          name,
          short_name,
          color_hex: palette.color,
          captain_participant_id: i === 0 ? hostPartId : null,
          starting_budget: input.starting_budget,
          remaining_budget: input.starting_budget,
          created_at: now,
        };
      });

      const hostParticipant = {
        id: hostPartId,
        auction_id: auctionId,
        user_id: hostUserId,
        guest_token: hostUserId,
        display_name: input.host_name.trim() || user?.display_name || 'Host',
        role: 'host' as const,
        team_id: teams[0]?.id ?? null,
        is_ready: true,
        is_connected: true,
        last_seen_at: now,
        created_at: now,
      };

      const sample = input.include_sample_players
        ? buildSamplePlayers(auctionId, input.base_price, Math.min(input.player_count, 12))
        : { players: [], ratings: [], auction_players: [] };

      const bundle: AuctionBundle = {
        auction: {
          id: auctionId,
          room_code: code,
          match_name: input.match_name.trim() || 'Turf Cricket Auction',
          host_user_id: hostUserId,
          status: 'lobby',
          bidding_mode: input.bidding_mode,
          current_auction_player_id: null,
          round_ends_at: null,
          paused_remaining_ms: null,
          created_at: now,
          updated_at: now,
        },
        settings: {
          auction_id: auctionId,
          player_count: input.player_count,
          team_count: input.team_count,
          starting_budget: input.starting_budget,
          base_price: input.base_price,
          bid_increment: input.bid_increment,
          timer_seconds: input.timer_seconds,
          selection_order: input.selection_order,
          rating_method: input.rating_method,
          self_rating_enabled: input.self_rating_enabled,
          reset_timer_on_bid: input.reset_timer_on_bid,
          min_squad_size: input.min_squad_size,
          max_squad_size: input.max_squad_size,
          everyone_assignment_rule: input.everyone_assignment_rule,
        },
        teams,
        participants: [hostParticipant],
        players: sample.players,
        ratings: sample.ratings,
        auction_players: sample.auction_players,
        bids: [],
        team_players: [],
        events: [
          {
            id: uid('ev'),
            auction_id: auctionId,
            actor_user_id: hostUserId,
            event_type: 'AUCTION_CREATED',
            payload: { match_name: input.match_name },
            created_at: now,
          },
        ],
      };

      commitAuctions((prev) => ({ ...prev, [code]: bundle }));
      return { ok: true, roomCode: code };
    },
    [commitAuctions, user]
  );

  const joinAuction = useCallback(
    async (code: string, displayName: string, asRole: ParticipantRole = 'player'): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      const target = auctions[normalized];
      if (!target) return { ok: false, error: `Room "${normalized}" not found.` };

      const cleanName = displayName.trim();
      if (!cleanName) return { ok: false, error: 'Please enter your name.' };

      const currentUserId = user?.id ?? uid('guest');
      const existingByUser = target.participants.find((p) => p.user_id === currentUserId);
      if (existingByUser) {
        return { ok: true, roomCode: normalized };
      }

      const duplicateName = target.participants.some(
        (p) => p.display_name.toLowerCase() === cleanName.toLowerCase()
      );
      if (duplicateName) {
        return { ok: false, error: `A participant named "${cleanName}" is already in this room.` };
      }

      const now = new Date().toISOString();
      const newPartId = uid('part');
      const newPlayerId = uid('player');

      const newParticipant = {
        id: newPartId,
        auction_id: target.auction.id,
        user_id: currentUserId,
        guest_token: currentUserId,
        display_name: cleanName,
        role: asRole,
        team_id: null,
        is_ready: false,
        is_connected: true,
        last_seen_at: now,
        created_at: now,
      };

      const duplicatePlayer = target.players.some(
        (pl) => pl.name.toLowerCase() === cleanName.toLowerCase()
      );

      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b) return prev;
        const nextPlayers = duplicatePlayer
          ? b.players
          : [
              ...b.players,
              {
                id: newPlayerId,
                auction_id: b.auction.id,
                participant_id: newPartId,
                name: cleanName,
                avatar_url: null,
                playing_style: 'All-Rounder' as const,
                is_wicketkeeper: false,
                base_price: b.settings.base_price,
                created_at: now,
              },
            ];
        const nextAps = duplicatePlayer
          ? b.auction_players
          : [
              ...b.auction_players,
              {
                id: uid('ap'),
                auction_id: b.auction.id,
                player_id: newPlayerId,
                sort_order: b.auction_players.length,
                status: 'queued' as const,
                current_bid: 0,
                highest_bidder_team_id: null,
                highest_bidder_participant_id: null,
                sold_price: null,
                sold_to_team_id: null,
                sold_at: null,
              },
            ];

        return {
          ...prev,
          [normalized]: {
            ...b,
            participants: [...b.participants, newParticipant],
            players: nextPlayers,
            auction_players: nextAps,
          },
        };
      });

      return { ok: true, roomCode: normalized };
    },
    [auctions, commitAuctions, user]
  );

  const toggleReady = useCallback(
    async (code: string, participantId: string): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b) return prev;
        return {
          ...prev,
          [normalized]: {
            ...b,
            participants: b.participants.map((p) =>
              p.id === participantId ? { ...p, is_ready: !p.is_ready } : p
            ),
          },
        };
      });
      return { ok: true };
    },
    [commitAuctions]
  );

  const updateParticipantTeam = useCallback(
    async (
      code: string,
      participantId: string,
      teamId: string | null,
      role?: ParticipantRole
    ): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b) return prev;
        const nextParticipants = b.participants.map((p) =>
          p.id === participantId ? { ...p, team_id: teamId, role: role ?? p.role } : p
        );
        const nextTeams = b.teams.map((t) => {
          if (teamId && t.id === teamId && (role === 'captain' || role === 'host')) {
            return { ...t, captain_participant_id: participantId };
          }
          if (t.captain_participant_id === participantId && t.id !== teamId) {
            return { ...t, captain_participant_id: null };
          }
          return t;
        });
        return {
          ...prev,
          [normalized]: {
            ...b,
            participants: nextParticipants,
            teams: nextTeams,
          },
        };
      });
      return { ok: true };
    },
    [commitAuctions]
  );

  const addPlayer = useCallback(
    async (
      code: string,
      playerInput: {
        name: string;
        playing_style: PlayingStyle;
        is_wicketkeeper: boolean;
        base_price: number;
        batting?: number | null;
        bowling?: number | null;
        fielding?: number | null;
        wicketkeeping?: number | null;
        overall?: number | null;
        rating_source?: 'host' | 'self';
      }
    ): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      const target = auctions[normalized];
      if (!target) return { ok: false, error: 'Auction not found.' };
      const cleanName = playerInput.name.trim();
      if (!cleanName) return { ok: false, error: 'Player name is required.' };
      if (target.players.some((p) => p.name.toLowerCase() === cleanName.toLowerCase())) {
        return { ok: false, error: `Player "${cleanName}" is already registered.` };
      }

      const now = new Date().toISOString();
      const pid = uid('player');
      const hasRating =
        playerInput.batting != null || playerInput.bowling != null || playerInput.overall != null;
      const bat = playerInput.batting ?? 70;
      const bowl = playerInput.bowling ?? 70;
      const field = playerInput.fielding ?? 75;
      const wk = playerInput.wicketkeeping ?? (playerInput.is_wicketkeeper ? 80 : 35);
      const overall =
        playerInput.overall ?? computeOverall(bat, bowl, field, wk, playerInput.playing_style);

      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b) return prev;
        return {
          ...prev,
          [normalized]: {
            ...b,
            players: [
              ...b.players,
              {
                id: pid,
                auction_id: b.auction.id,
                participant_id: null,
                name: cleanName,
                avatar_url: null,
                playing_style: playerInput.playing_style,
                is_wicketkeeper: playerInput.is_wicketkeeper,
                base_price: playerInput.base_price,
                created_at: now,
              },
            ],
            ratings: hasRating
              ? [
                  ...b.ratings,
                  {
                    id: uid('rat'),
                    player_id: pid,
                    auction_id: b.auction.id,
                    batting: bat,
                    bowling: bowl,
                    fielding: field,
                    wicketkeeping: wk,
                    overall,
                    rating_source: playerInput.rating_source ?? 'host',
                    updated_at: now,
                  },
                ]
              : b.ratings,
            auction_players: [
              ...b.auction_players,
              {
                id: uid('ap'),
                auction_id: b.auction.id,
                player_id: pid,
                sort_order: b.auction_players.length,
                status: 'queued',
                current_bid: 0,
                highest_bidder_team_id: null,
                highest_bidder_participant_id: null,
                sold_price: null,
                sold_to_team_id: null,
                sold_at: null,
              },
            ],
          },
        };
      });
      return { ok: true };
    },
    [auctions, commitAuctions]
  );

  const updatePlayer = useCallback(
    async (
      code: string,
      playerId: string,
      updates: {
        name?: string;
        playing_style?: PlayingStyle;
        is_wicketkeeper?: boolean;
        base_price?: number;
        batting?: number | null;
        bowling?: number | null;
        fielding?: number | null;
        wicketkeeping?: number | null;
        overall?: number | null;
        rating_source?: 'host' | 'self';
      }
    ): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      const now = new Date().toISOString();
      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b) return prev;
        const targetPlayer = b.players.find((p) => p.id === playerId);
        if (!targetPlayer) return prev;

        const nextStyle = updates.playing_style ?? targetPlayer.playing_style;
        const nextPlayers = b.players.map((p) =>
          p.id === playerId
            ? {
                ...p,
                name: updates.name?.trim() || p.name,
                playing_style: nextStyle,
                is_wicketkeeper: updates.is_wicketkeeper ?? p.is_wicketkeeper,
                base_price: updates.base_price ?? p.base_price,
              }
            : p
        );

        const existingRating = b.ratings.find((r) => r.player_id === playerId);
        const bat = updates.batting ?? existingRating?.batting ?? 70;
        const bowl = updates.bowling ?? existingRating?.bowling ?? 70;
        const field = updates.fielding ?? existingRating?.fielding ?? 75;
        const wk = updates.wicketkeeping ?? existingRating?.wicketkeeping ?? 40;
        const overall = updates.overall ?? computeOverall(bat, bowl, field, wk, nextStyle);

        const nextRatings = existingRating
          ? b.ratings.map((r) =>
              r.player_id === playerId
                ? {
                    ...r,
                    batting: bat,
                    bowling: bowl,
                    fielding: field,
                    wicketkeeping: wk,
                    overall,
                    rating_source: updates.rating_source ?? r.rating_source,
                    updated_at: now,
                  }
                : r
            )
          : [
              ...b.ratings,
              {
                id: uid('rat'),
                player_id: playerId,
                auction_id: b.auction.id,
                batting: bat,
                bowling: bowl,
                fielding: field,
                wicketkeeping: wk,
                overall,
                rating_source: updates.rating_source ?? 'host',
                updated_at: now,
              },
            ];

        return {
          ...prev,
          [normalized]: {
            ...b,
            players: nextPlayers,
            ratings: nextRatings,
          },
        };
      });
      return { ok: true };
    },
    [commitAuctions]
  );

  const removePlayer = useCallback(
    async (code: string, playerId: string): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b) return prev;
        return {
          ...prev,
          [normalized]: {
            ...b,
            players: b.players.filter((p) => p.id !== playerId),
            ratings: b.ratings.filter((r) => r.player_id !== playerId),
            auction_players: b.auction_players.filter((ap) => ap.player_id !== playerId),
          },
        };
      });
      return { ok: true };
    },
    [commitAuctions]
  );

  const startAuction = useCallback(
    async (code: string): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      const target = auctions[normalized];
      if (!target) return { ok: false, error: 'Auction not found.' };
      if (target.players.length === 0) return { ok: false, error: 'Add at least 1 player before starting.' };

      if (target.auction.bidding_mode === 'auto') {
        const drafted = runAutoTeamSelection(target);
        commitAuctions((prev) => ({ ...prev, [normalized]: drafted }));
        return { ok: true };
      }

      const now = new Date().toISOString();
      const ordered = orderAuctionPlayers(target);
      const firstQueued = ordered.find((ap) => ap.status === 'queued' || ap.status === 'unsold');
      if (!firstQueued) return { ok: false, error: 'No queued players to auction.' };

      const updatedAps = ordered.map((ap) =>
        ap.id === firstQueued.id ? { ...ap, status: 'active' as const, current_bid: 0 } : ap
      );
      const roundEndsAt = new Date(Date.now() + target.settings.timer_seconds * 1000).toISOString();

      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b) return prev;
        return {
          ...prev,
          [normalized]: {
            ...b,
            auction: {
              ...b.auction,
              status: 'live',
              current_auction_player_id: firstQueued.id,
              round_ends_at: roundEndsAt,
              paused_remaining_ms: null,
              updated_at: now,
            },
            auction_players: updatedAps,
            events: [
              {
                id: uid('ev'),
                auction_id: b.auction.id,
                actor_user_id: user?.id ?? null,
                event_type: 'AUCTION_STARTED',
                payload: { first_player_id: firstQueued.player_id },
                created_at: now,
              },
              ...b.events,
            ],
          },
        };
      });
      return { ok: true };
    },
    [auctions, commitAuctions, user]
  );

  const pauseAuction = useCallback(
    async (code: string): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b || b.auction.status !== 'live') return prev;
        const remaining = b.auction.round_ends_at
          ? Math.max(1000, new Date(b.auction.round_ends_at).getTime() - Date.now())
          : b.settings.timer_seconds * 1000;
        return {
          ...prev,
          [normalized]: {
            ...b,
            auction: {
              ...b.auction,
              status: 'paused',
              paused_remaining_ms: remaining,
              round_ends_at: null,
              updated_at: new Date().toISOString(),
            },
          },
        };
      });
      return { ok: true };
    },
    [commitAuctions]
  );

  const resumeAuction = useCallback(
    async (code: string): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b || b.auction.status !== 'paused') return prev;
        const rem = b.auction.paused_remaining_ms ?? b.settings.timer_seconds * 1000;
        return {
          ...prev,
          [normalized]: {
            ...b,
            auction: {
              ...b.auction,
              status: 'live',
              round_ends_at: new Date(Date.now() + rem).toISOString(),
              paused_remaining_ms: null,
              updated_at: new Date().toISOString(),
            },
          },
        };
      });
      return { ok: true };
    },
    [commitAuctions]
  );

  const placeBid = useCallback(
    async (code: string, teamId: string, participantId: string, amount: number): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      const target = auctions[normalized];
      if (!target) return { ok: false, error: 'Auction not found.' };

      const check = validateBid(target, teamId, participantId, amount);
      if (!check.ok) return check;

      const now = new Date().toISOString();
      const activeApId = target.auction.current_auction_player_id!;
      const newEndsAt = target.settings.reset_timer_on_bid
        ? new Date(Date.now() + target.settings.timer_seconds * 1000).toISOString()
        : target.auction.round_ends_at;

      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b) return prev;
        return {
          ...prev,
          [normalized]: {
            ...b,
            auction: {
              ...b.auction,
              round_ends_at: newEndsAt,
              updated_at: now,
            },
            auction_players: b.auction_players.map((ap) =>
              ap.id === activeApId
                ? {
                    ...ap,
                    current_bid: amount,
                    highest_bidder_team_id: teamId,
                    highest_bidder_participant_id: participantId,
                  }
                : ap
            ),
            bids: [
              {
                id: uid('bid'),
                auction_id: b.auction.id,
                auction_player_id: activeApId,
                team_id: teamId,
                participant_id: participantId,
                amount,
                created_at: now,
              },
              ...b.bids,
            ],
          },
        };
      });

      return { ok: true };
    },
    [auctions, commitAuctions]
  );

  const finalizeCurrentPlayer = useCallback(
    async (code: string, forceUnsold = false): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      const target = auctions[normalized];
      if (!target) return { ok: false, error: 'Auction not found.' };
      const activeAp = target.auction_players.find(
        (ap) => ap.id === target.auction.current_auction_player_id && ap.status === 'active'
      );
      if (!activeAp) return { ok: false, error: 'No active player.' };

      const now = new Date().toISOString();
      const isSold = !forceUnsold && Boolean(activeAp.highest_bidder_team_id) && activeAp.current_bid > 0;
      const winningTeamId = isSold ? activeAp.highest_bidder_team_id! : null;
      const finalPrice = isSold ? activeAp.current_bid : 0;

      const outcome: 'sold' | 'unsold' = isSold ? 'sold' : 'unsold';

      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b) return prev;

        const nextTeams = isSold && winningTeamId
          ? b.teams.map((t) =>
              t.id === winningTeamId
                ? { ...t, remaining_budget: Math.max(0, t.remaining_budget - finalPrice) }
                : t
            )
          : b.teams;

        const nextTeamPlayers =
          isSold && winningTeamId
            ? [
                ...b.team_players,
                {
                  id: uid('tp'),
                  auction_id: b.auction.id,
                  team_id: winningTeamId,
                  player_id: activeAp.player_id,
                  purchase_price: finalPrice,
                  acquired_via: 'auction' as const,
                  created_at: now,
                },
              ]
            : b.team_players;

        const intermediateAps = b.auction_players.map((ap) =>
          ap.id === activeAp.id
            ? {
                ...ap,
                status: isSold ? ('sold' as const) : ('unsold' as const),
                sold_price: isSold ? finalPrice : null,
                sold_to_team_id: isSold ? winningTeamId : null,
                sold_at: isSold ? now : null,
              }
            : ap
        );

        const nextQueued = intermediateAps
          .filter((ap) => ap.status === 'queued')
          .sort((x, y) => x.sort_order - y.sort_order)[0];

        const nextAps = nextQueued
          ? intermediateAps.map((ap) => (ap.id === nextQueued.id ? { ...ap, status: 'active' as const } : ap))
          : intermediateAps;

        return {
          ...prev,
          [normalized]: {
            ...b,
            auction: {
              ...b.auction,
              status: nextQueued ? 'live' : 'completed',
              current_auction_player_id: nextQueued ? nextQueued.id : null,
              round_ends_at: nextQueued
                ? new Date(Date.now() + b.settings.timer_seconds * 1000).toISOString()
                : null,
              updated_at: now,
            },
            teams: nextTeams,
            team_players: nextTeamPlayers,
            auction_players: nextAps,
            events: [
              {
                id: uid('ev'),
                auction_id: b.auction.id,
                actor_user_id: user?.id ?? null,
                event_type: isSold ? 'PLAYER_SOLD' : 'PLAYER_UNSOLD',
                payload: {
                  player_id: activeAp.player_id,
                  team_id: winningTeamId,
                  price: finalPrice,
                },
                created_at: now,
              },
              ...b.events,
            ],
          },
        };
      });

      return { ok: true, outcome, teamId: winningTeamId ?? undefined, price: finalPrice };
    },
    [auctions, commitAuctions, user]
  );

  const skipCurrentPlayer = useCallback(
    async (code: string): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b || !b.auction.current_auction_player_id) return prev;
        const now = new Date().toISOString();
        const intermediateAps = b.auction_players.map((ap) =>
          ap.id === b.auction.current_auction_player_id
            ? { ...ap, status: 'unsold' as const, current_bid: 0, highest_bidder_team_id: null }
            : ap
        );
        const nextQueued = intermediateAps
          .filter((ap) => ap.status === 'queued')
          .sort((x, y) => x.sort_order - y.sort_order)[0];
        const nextAps = nextQueued
          ? intermediateAps.map((ap) => (ap.id === nextQueued.id ? { ...ap, status: 'active' as const } : ap))
          : intermediateAps;

        return {
          ...prev,
          [normalized]: {
            ...b,
            auction: {
              ...b.auction,
              status: nextQueued ? 'live' : 'completed',
              current_auction_player_id: nextQueued ? nextQueued.id : null,
              round_ends_at: nextQueued
                ? new Date(Date.now() + b.settings.timer_seconds * 1000).toISOString()
                : null,
              updated_at: now,
            },
            auction_players: nextAps,
          },
        };
      });
      return { ok: true };
    },
    [commitAuctions]
  );

  const reauctionUnsold = useCallback(
    async (code: string): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      const target = auctions[normalized];
      if (!target) return { ok: false, error: 'Auction not found.' };
      const unsoldList = target.auction_players.filter((ap) => ap.status === 'unsold' || ap.status === 'skipped');
      if (unsoldList.length === 0) return { ok: false, error: 'No unsold players to re-auction.' };

      const now = new Date().toISOString();
      const firstUnsold = unsoldList[0];

      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b) return prev;
        const hasActive = b.auction_players.some((ap) => ap.status === 'active');
        return {
          ...prev,
          [normalized]: {
            ...b,
            auction: {
              ...b.auction,
              status: 'live',
              current_auction_player_id: hasActive ? b.auction.current_auction_player_id : firstUnsold.id,
              round_ends_at: hasActive
                ? b.auction.round_ends_at
                : new Date(Date.now() + b.settings.timer_seconds * 1000).toISOString(),
              updated_at: now,
            },
            auction_players: b.auction_players.map((ap) => {
              if (!hasActive && ap.id === firstUnsold.id) {
                return {
                  ...ap,
                  status: 'active',
                  current_bid: 0,
                  highest_bidder_team_id: null,
                  highest_bidder_participant_id: null,
                };
              }
              if (ap.status === 'unsold' || ap.status === 'skipped') {
                return {
                  ...ap,
                  status: 'queued',
                  current_bid: 0,
                  highest_bidder_team_id: null,
                  highest_bidder_participant_id: null,
                };
              }
              return ap;
            }),
            events: [
              {
                id: uid('ev'),
                auction_id: b.auction.id,
                actor_user_id: user?.id ?? null,
                event_type: 'REAUCTION_UNSOLD',
                payload: { count: unsoldList.length },
                created_at: now,
              },
              ...b.events,
            ],
          },
        };
      });
      return { ok: true };
    },
    [auctions, commitAuctions, user]
  );

  const undoLastSale = useCallback(
    async (code: string): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      const target = auctions[normalized];
      if (!target) return { ok: false, error: 'Auction not found.' };
      if (target.team_players.length === 0) return { ok: false, error: 'No completed sales to undo.' };

      const lastTp = target.team_players[target.team_players.length - 1];
      const now = new Date().toISOString();

      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b) return prev;
        return {
          ...prev,
          [normalized]: {
            ...b,
            teams: b.teams.map((t) =>
              t.id === lastTp.team_id
                ? { ...t, remaining_budget: t.remaining_budget + lastTp.purchase_price }
                : t
            ),
            team_players: b.team_players.filter((tp) => tp.id !== lastTp.id),
            auction_players: b.auction_players.map((ap) =>
              ap.player_id === lastTp.player_id
                ? {
                    ...ap,
                    status: 'unsold',
                    sold_price: null,
                    sold_to_team_id: null,
                    sold_at: null,
                    current_bid: 0,
                    highest_bidder_team_id: null,
                    highest_bidder_participant_id: null,
                  }
                : ap
            ),
            events: [
              {
                id: uid('ev'),
                auction_id: b.auction.id,
                actor_user_id: user?.id ?? null,
                event_type: 'SALE_UNDONE',
                payload: {
                  player_id: lastTp.player_id,
                  team_id: lastTp.team_id,
                  refunded_price: lastTp.purchase_price,
                },
                created_at: now,
              },
              ...b.events,
            ],
          },
        };
      });
      return { ok: true };
    },
    [auctions, commitAuctions, user]
  );

  const endAuction = useCallback(
    async (code: string): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      const now = new Date().toISOString();
      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b) return prev;
        return {
          ...prev,
          [normalized]: {
            ...b,
            auction: {
              ...b.auction,
              status: 'completed',
              current_auction_player_id: null,
              round_ends_at: null,
              updated_at: now,
            },
            auction_players: b.auction_players.map((ap) =>
              ap.status === 'active' || ap.status === 'queued' ? { ...ap, status: 'unsold' } : ap
            ),
            events: [
              {
                id: uid('ev'),
                auction_id: b.auction.id,
                actor_user_id: user?.id ?? null,
                event_type: 'AUCTION_ENDED',
                payload: {},
                created_at: now,
              },
              ...b.events,
            ],
          },
        };
      });
      return { ok: true };
    },
    [commitAuctions, user]
  );

  const runAutoDraft = useCallback(
    async (code: string): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      const target = auctions[normalized];
      if (!target) return { ok: false, error: 'Auction not found.' };
      const drafted = runAutoTeamSelection(target);
      commitAuctions((prev) => ({ ...prev, [normalized]: drafted }));
      return { ok: true };
    },
    [auctions, commitAuctions]
  );

  const resetDemoData = useCallback(() => {
    const initial = createInitialDemoAuctions();
    commitAuctions(() => initial);
  }, [commitAuctions]);

  // ==========================================================================
  // PLAYER REGISTRATION PORTAL & AUCTION INTEGRATION
  // ==========================================================================

  const commitProfiles = useCallback(
    (updater: (prev: PlayerProfileRecord[]) => PlayerProfileRecord[]) => {
      setPlayerProfiles((prev) => {
        const next = updater(prev);
        try {
          localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(next));
          channelRef.current?.postMessage({ type: 'SYNC_PROFILES', payload: next });
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  const commitRegistrations = useCallback(
    (updater: (prev: AuctionPlayerRegistration[]) => AuctionPlayerRegistration[]) => {
      setRegistrations((prev) => {
        const next = updater(prev);
        try {
          localStorage.setItem(REGISTRATIONS_STORAGE_KEY, JSON.stringify(next));
          channelRef.current?.postMessage({ type: 'SYNC_REGISTRATIONS', payload: next });
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  const getMyPlayerProfile = useCallback((): PlayerProfileRecord | null => {
    if (!user) return null;
    return playerProfiles.find((p) => p.user_id === user.id) ?? null;
  }, [playerProfiles, user]);

  const registerPlayerProfile = useCallback(
    async (input: RegisterPlayerProfileInput): Promise<ActionResult> => {
      if (!input.full_name.trim()) return { ok: false, error: 'Full name is required.' };
      if (!input.mobile.trim()) return { ok: false, error: 'Mobile number is required.' };

      const activeUserId = user?.id ?? uid('user');
      if (!user) {
        loginDemo(input.full_name.trim(), input.email ?? undefined);
      }

      const existing = playerProfiles.find((p) => p.user_id === activeUserId);
      if (existing) {
        return { ok: false, error: 'You already have a registered player profile.' };
      }

      let playerId = generatePlayerId();
      while (playerProfiles.some((p) => p.player_id === playerId)) {
        playerId = generatePlayerId();
      }

      const now = new Date().toISOString();
      const record: PlayerProfileRecord = {
        id: uid('prof'),
        user_id: activeUserId,
        player_id: playerId,
        full_name: input.full_name.trim(),
        profile_photo: input.profile_photo,
        age: input.age,
        mobile: input.mobile.trim(),
        email: input.email?.trim() || null,
        city: input.city.trim(),
        playing_role: input.playing_role,
        batting_style: input.batting_style,
        bowling_style: input.bowling_style,
        preferred_position: input.preferred_position,
        wicketkeeping: input.wicketkeeping,
        experience: input.experience,
        batting_rating: input.batting_rating,
        bowling_rating: input.bowling_rating,
        fielding_rating: input.fielding_rating,
        wicketkeeping_rating: input.wicketkeeping_rating,
        created_at: now,
        updated_at: now,
      };

      commitProfiles((prev) => [record, ...prev]);
      return { ok: true, playerId };
    },
    [commitProfiles, loginDemo, playerProfiles, user]
  );

  const updatePlayerProfile = useCallback(
    async (profileId: string, updates: Partial<RegisterPlayerProfileInput>): Promise<ActionResult> => {
      const target = playerProfiles.find((p) => p.id === profileId);
      if (!target) return { ok: false, error: 'Profile not found.' };
      if (user && target.user_id !== user.id) {
        return { ok: false, error: 'You can only edit your own player profile.' };
      }

      const now = new Date().toISOString();
      commitProfiles((prev) =>
        prev.map((p) =>
          p.id === profileId
            ? {
                ...p,
                ...updates,
                full_name: updates.full_name?.trim() || p.full_name,
                mobile: updates.mobile?.trim() || p.mobile,
                city: updates.city !== undefined ? updates.city.trim() : p.city,
                updated_at: now,
              }
            : p
        )
      );
      return { ok: true };
    },
    [commitProfiles, playerProfiles, user]
  );

  const searchPublicPlayerProfiles = useCallback(
    (query: string): PublicPlayerProfile[] => {
      const q = query.trim().toLowerCase();
      const filtered = q
        ? playerProfiles.filter(
            (p) =>
              p.player_id.toLowerCase().includes(q) ||
              p.full_name.toLowerCase().includes(q) ||
              p.city.toLowerCase().includes(q) ||
              p.playing_role.toLowerCase().includes(q)
          )
        : playerProfiles;

      // Strip private fields (mobile, email)
      return filtered.map((p) => {
        const { mobile: _m, email: _e, ...publicFields } = p;
        void _m;
        void _e;
        return publicFields;
      });
    },
    [playerProfiles]
  );

  const addProfileIntoAuction = useCallback(
    (bundle: AuctionBundle, profile: PlayerProfileRecord): AuctionBundle => {
      const alreadyInAuction = bundle.players.some(
        (pl) =>
          pl.player_profile_id === profile.id ||
          pl.name.toLowerCase() === profile.full_name.toLowerCase()
      );
      if (alreadyInAuction) return bundle;

      const now = new Date().toISOString();
      const partId = uid('part');
      const playerId = uid('player');
      const styleMap: Record<PlayerProfileRecord['playing_role'], PlayingStyle> = {
        Batsman: 'Batsman',
        Bowler: 'Bowler',
        'All-rounder': 'All-Rounder',
        Wicketkeeper: 'Wicketkeeper',
      };
      const mappedStyle = styleMap[profile.playing_role];

      const hasRatings =
        profile.batting_rating != null ||
        profile.bowling_rating != null ||
        profile.fielding_rating != null;
      const bat = (profile.batting_rating ?? 7) * 10;
      const bowl = (profile.bowling_rating ?? 7) * 10;
      const field = (profile.fielding_rating ?? 7) * 10;
      const wk = (profile.wicketkeeping_rating ?? (profile.wicketkeeping ? 8 : 3)) * 10;
      const overall = computeOverall(bat, bowl, field, wk, mappedStyle);

      const alreadyPart = bundle.participants.some((pt) => pt.user_id === profile.user_id);

      return {
        ...bundle,
        participants: alreadyPart
          ? bundle.participants
          : [
              ...bundle.participants,
              {
                id: partId,
                auction_id: bundle.auction.id,
                user_id: profile.user_id,
                guest_token: profile.user_id,
                display_name: profile.full_name,
                role: 'player',
                team_id: null,
                is_ready: true,
                is_connected: true,
                last_seen_at: now,
                created_at: now,
              },
            ],
        players: [
          ...bundle.players,
          {
            id: playerId,
            auction_id: bundle.auction.id,
            participant_id: alreadyPart ? null : partId,
            player_profile_id: profile.id,
            name: profile.full_name,
            avatar_url: profile.profile_photo,
            playing_style: mappedStyle,
            is_wicketkeeper: profile.wicketkeeping || mappedStyle === 'Wicketkeeper',
            base_price: bundle.settings.base_price,
            created_at: now,
          },
        ],
        ratings: hasRatings
          ? [
              ...bundle.ratings,
              {
                id: uid('rat'),
                player_id: playerId,
                auction_id: bundle.auction.id,
                batting: bat,
                bowling: bowl,
                fielding: field,
                wicketkeeping: wk,
                overall,
                rating_source: 'self',
                updated_at: now,
              },
            ]
          : bundle.ratings,
        auction_players: [
          ...bundle.auction_players,
          {
            id: uid('ap'),
            auction_id: bundle.auction.id,
            player_id: playerId,
            sort_order: bundle.auction_players.length,
            status: 'queued',
            current_bid: 0,
            highest_bidder_team_id: null,
            highest_bidder_participant_id: null,
            sold_price: null,
            sold_to_team_id: null,
            sold_at: null,
          },
        ],
      };
    },
    []
  );

  const requestJoinAuctionWithProfile = useCallback(
    async (roomCode: string): Promise<ActionResult> => {
      const normalized = roomCode.trim().toUpperCase();
      const target = auctions[normalized];
      if (!target) return { ok: false, error: `Auction room "${normalized}" not found.` };

      const myProfile = getMyPlayerProfile();
      if (!myProfile) {
        return { ok: false, error: 'Please create your Player Profile first before joining an auction.' };
      }

      const duplicate = registrations.some(
        (r) =>
          r.auction_id === target.auction.id &&
          r.player_profile_id === myProfile.id &&
          r.registration_status !== 'withdrawn'
      );
      if (duplicate) {
        return { ok: false, error: 'You have already registered for this auction.' };
      }

      const newReg: AuctionPlayerRegistration = {
        id: uid('reg'),
        auction_id: target.auction.id,
        player_profile_id: myProfile.id,
        registration_status: 'requested',
        approval_status: 'pending',
        registered_at: new Date().toISOString(),
      };

      commitRegistrations((prev) => [newReg, ...prev]);
      return { ok: true, roomCode: normalized };
    },
    [auctions, commitRegistrations, getMyPlayerProfile, registrations]
  );

  const approveRegistration = useCallback(
    async (registrationId: string): Promise<ActionResult> => {
      const reg = registrations.find((r) => r.id === registrationId);
      if (!reg) return { ok: false, error: 'Registration not found.' };

      const profile = playerProfiles.find((p) => p.id === reg.player_profile_id);
      if (!profile) return { ok: false, error: 'Player profile not found.' };

      const bundleEntry = Object.entries(auctions).find(([, b]) => b.auction.id === reg.auction_id);
      if (!bundleEntry) return { ok: false, error: 'Auction not found.' };

      const [code] = bundleEntry;
      commitRegistrations((prev) =>
        prev.map((r) => (r.id === registrationId ? { ...r, approval_status: 'approved' } : r))
      );
      commitAuctions((prev) => {
        const b = prev[code];
        if (!b) return prev;
        return { ...prev, [code]: addProfileIntoAuction(b, profile) };
      });
      return { ok: true };
    },
    [addProfileIntoAuction, auctions, commitAuctions, commitRegistrations, playerProfiles, registrations]
  );

  const rejectRegistration = useCallback(
    async (registrationId: string): Promise<ActionResult> => {
      commitRegistrations((prev) =>
        prev.map((r) => (r.id === registrationId ? { ...r, approval_status: 'rejected' } : r))
      );
      return { ok: true };
    },
    [commitRegistrations]
  );

  const importRegisteredPlayers = useCallback(
    async (roomCode: string, profileIds: string[]): Promise<ActionResult> => {
      const normalized = roomCode.trim().toUpperCase();
      const target = auctions[normalized];
      if (!target) return { ok: false, error: 'Auction not found.' };
      if (profileIds.length === 0) return { ok: false, error: 'Select at least one player to import.' };

      const now = new Date().toISOString();
      const newRegs: AuctionPlayerRegistration[] = [];

      commitAuctions((prev) => {
        let updated = prev[normalized];
        if (!updated) return prev;
        for (const pid of profileIds) {
          const prof = playerProfiles.find((p) => p.id === pid);
          if (!prof) continue;
          updated = addProfileIntoAuction(updated, prof);

          const hasReg = registrations.some(
            (r) => r.auction_id === updated.auction.id && r.player_profile_id === pid
          );
          if (!hasReg) {
            newRegs.push({
              id: uid('reg'),
              auction_id: updated.auction.id,
              player_profile_id: pid,
              registration_status: 'imported',
              approval_status: 'approved',
              registered_at: now,
            });
          }
        }
        return { ...prev, [normalized]: updated };
      });

      if (newRegs.length > 0) {
        commitRegistrations((prev) => [...newRegs, ...prev]);
      }

      return { ok: true };
    },
    [addProfileIntoAuction, auctions, commitAuctions, commitRegistrations, playerProfiles, registrations]
  );

  const value = useMemo<AuctionStoreContextValue>(
    () => ({
      isDemoMode,
      user,
      auctions,
      hydrated,
      loginDemo,
      signInWithSupabase,
      signUpWithSupabase,
      logout,
      getAuctionByCode,
      createAuction,
      joinAuction,
      toggleReady,
      updateParticipantTeam,
      addPlayer,
      updatePlayer,
      removePlayer,
      startAuction,
      pauseAuction,
      resumeAuction,
      placeBid,
      finalizeCurrentPlayer,
      skipCurrentPlayer,
      reauctionUnsold,
      undoLastSale,
      endAuction,
      runAutoDraft,
      resetDemoData,
      playerProfiles,
      registrations,
      getMyPlayerProfile,
      registerPlayerProfile,
      updatePlayerProfile,
      searchPublicPlayerProfiles,
      requestJoinAuctionWithProfile,
      approveRegistration,
      rejectRegistration,
      importRegisteredPlayers,
    }),
    [
      isDemoMode,
      user,
      auctions,
      hydrated,
      loginDemo,
      signInWithSupabase,
      signUpWithSupabase,
      logout,
      getAuctionByCode,
      createAuction,
      joinAuction,
      toggleReady,
      updateParticipantTeam,
      addPlayer,
      updatePlayer,
      removePlayer,
      startAuction,
      pauseAuction,
      resumeAuction,
      placeBid,
      finalizeCurrentPlayer,
      skipCurrentPlayer,
      reauctionUnsold,
      undoLastSale,
      endAuction,
      runAutoDraft,
      resetDemoData,
      playerProfiles,
      registrations,
      getMyPlayerProfile,
      registerPlayerProfile,
      updatePlayerProfile,
      searchPublicPlayerProfiles,
      requestJoinAuctionWithProfile,
      approveRegistration,
      rejectRegistration,
      importRegisteredPlayers,
    ]
  );

  return <AuctionStoreContext.Provider value={value}>{children}</AuctionStoreContext.Provider>;
}

export function useAuctionStore(): AuctionStoreContextValue {
  const ctx = useContext(AuctionStoreContext);
  if (!ctx) throw new Error('useAuctionStore must be used inside AuctionStoreProvider');
  return ctx;
}
