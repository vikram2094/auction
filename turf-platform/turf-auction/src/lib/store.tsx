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
import type {
  CreateMatchConfig,
  DeliveryInput,
  MatchAccessRole,
  MatchBundle,
  MatchCommentary,
  MatchInnings,
  MatchScoringEvent,
} from '@/types/match';
import {
  computeMatchResult,
  formatOvers,
  generateBallCommentary,
  recalculateInnings,
} from '@/lib/cricket-scoring';
import { getSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase/client';
import {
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
const MATCHES_STORAGE_KEY = 'turf_auction_matches_v1';
const MATCH_STATS_SHARED_KEY = 'turf_platform_match_stats_v1';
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
  isOnline: boolean;
  // Auth
  loginDemo: (displayName: string, email?: string) => void;
  signInWithSupabase: (email: string, password: string) => Promise<ActionResult>;
  signUpWithSupabase: (email: string, password: string, displayName: string) => Promise<ActionResult>;
  logout: () => Promise<void>;
  // Auction lifecycle
  getAuctionByCode: (code: string) => AuctionBundle | null;
  syncRoomFromServer: (code: string) => Promise<AuctionBundle | null>;
  pushRoomToServer: (bundle: AuctionBundle) => Promise<void>;
  createAuction: (input: CreateAuctionInput) => Promise<ActionResult>;
  joinAuction: (code: string, displayName: string, asRole?: ParticipantRole) => Promise<ActionResult>;
  registerCaptainViaQR: (
    code: string,
    token: string,
    input: { fullName: string; mobile: string; teamId: string }
  ) => Promise<ActionResult & { participantId?: string }>;
  approveCaptain: (code: string, participantId: string, teamId: string) => Promise<ActionResult>;
  rejectCaptain: (code: string, participantId: string) => Promise<ActionResult>;
  reassignCaptainTeam: (code: string, participantId: string, newTeamId: string) => Promise<ActionResult>;
  toggleReady: (code: string, participantId: string) => Promise<ActionResult>;
  updateParticipantTeam: (code: string, participantId: string, teamId: string | null, role?: ParticipantRole) => Promise<ActionResult>;
  // Auction-specific player settings (no permanent profile editing)
  updateAuctionPlayerBasePrice: (code: string, playerId: string, basePrice: number) => Promise<ActionResult>;
  setAuctionPlayersWithBasePrices: (
    code: string,
    items: Array<{ profileId: string; basePrice: number }>
  ) => Promise<ActionResult>;
  removePlayer: (code: string, playerId: string) => Promise<ActionResult>;
  // Live auction actions
  startAuction: (code: string) => Promise<ActionResult>;
  pauseAuction: (code: string) => Promise<ActionResult>;
  resumeAuction: (code: string) => Promise<ActionResult>;
  placeBid: (code: string, teamId: string, participantId: string, amount: number) => Promise<ActionResult>;
  finalizeCurrentPlayer: (code: string, forceUnsold?: boolean) => Promise<ActionResult>;
  skipCurrentPlayer: (code: string) => Promise<ActionResult>;
  changeCurrentPlayer: (code: string, auctionPlayerId: string) => Promise<ActionResult>;
  reauctionUnsold: (code: string) => Promise<ActionResult>;
  undoLastSale: (code: string) => Promise<ActionResult>;
  endAuction: (code: string) => Promise<ActionResult>;
  runAutoDraft: (code: string) => Promise<ActionResult>;
  resetDemoData: () => void;
  // Player Registration Portal
  playerProfiles: PlayerProfileRecord[];
  registrations: AuctionPlayerRegistration[];
  refreshPlayerProfilesFromPortal: () => Promise<void>;
  removeRegisteredPlayerProfile: (profileId: string) => Promise<ActionResult>;
  getMyPlayerProfile: () => PlayerProfileRecord | null;
  registerPlayerProfile: (input: RegisterPlayerProfileInput) => Promise<ActionResult>;
  updatePlayerProfile: (profileId: string, updates: Partial<RegisterPlayerProfileInput>) => Promise<ActionResult>;
  searchPublicPlayerProfiles: (query: string) => PublicPlayerProfile[];
  requestJoinAuctionWithProfile: (roomCode: string) => Promise<ActionResult>;
  approveRegistration: (registrationId: string) => Promise<ActionResult>;
  rejectRegistration: (registrationId: string) => Promise<ActionResult>;
  importRegisteredPlayers: (roomCode: string, profileIds: string[]) => Promise<ActionResult>;
  // Live Match Scoring
  matches: Record<string, MatchBundle>;
  getMatchByCode: (roomCode: string) => MatchBundle | null;
  createMatchFromAuction: (roomCode: string, config: CreateMatchConfig) => Promise<ActionResult>;
  recordDelivery: (roomCode: string, input: DeliveryInput) => Promise<ActionResult>;
  undoLastDelivery: (roomCode: string) => Promise<ActionResult>;
  editScoringEvent: (roomCode: string, eventId: string, updates: Partial<DeliveryInput>) => Promise<ActionResult>;
  deleteScoringEvent: (roomCode: string, eventId: string) => Promise<ActionResult>;
  selectNextBowler: (roomCode: string, bowlerPlayerId: string) => Promise<ActionResult>;
  swapStrike: (roomCode: string) => Promise<ActionResult>;
  startSecondInnings: (roomCode: string, strikerId: string, nonStrikerId: string, bowlerId: string) => Promise<ActionResult>;
  endInningsEarly: (roomCode: string) => Promise<ActionResult>;
  addManualCommentary: (roomCode: string, text: string) => Promise<ActionResult>;
  setMatchScorerRole: (roomCode: string, displayName: string, role: MatchAccessRole) => Promise<ActionResult>;
  confirmMatchResult: (roomCode: string) => Promise<ActionResult>;
}

const AuctionStoreContext = createContext<AuctionStoreContextValue | null>(null);

export function AuctionStoreProvider({ children }: { children: React.ReactNode }) {
  const isDemoMode = !isSupabaseConfigured();
  const [auctions, setAuctions] = useState<Record<string, AuctionBundle>>({});
  const [matches, setMatches] = useState<Record<string, MatchBundle>>({});
  const [playerProfiles, setPlayerProfiles] = useState<PlayerProfileRecord[]>([]);
  const [registrations, setRegistrations] = useState<AuctionPlayerRegistration[]>([]);
  const [user, setUser] = useState<AppUser | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    const updateOnline = () => setIsOnline(navigator.onLine);
    const t = setTimeout(updateOnline, 0);
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    return () => {
      clearTimeout(t);
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
    };
  }, []);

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

        const CLEANUP_KEY = 'turf_auction_cleanup_v2';
        const needsCleanup = !localStorage.getItem(CLEANUP_KEY);
        if (needsCleanup) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({}));
          localStorage.setItem(MATCHES_STORAGE_KEY, JSON.stringify({}));
          localStorage.setItem(REGISTRATIONS_STORAGE_KEY, JSON.stringify([]));
          localStorage.setItem(CLEANUP_KEY, new Date().toISOString());
          setAuctions({});
          setMatches({});
          setRegistrations([]);
        } else {
          const savedAuctions = localStorage.getItem(STORAGE_KEY);
          if (savedAuctions) {
            const parsed = JSON.parse(savedAuctions) as Record<string, AuctionBundle>;
            const cleaned: Record<string, AuctionBundle> = {};
            for (const [k, b] of Object.entries(parsed)) {
              if (b.auction.id.startsWith('demo-auction-')) continue;
              const realPlayerIds = new Set(
                b.players.filter((pl) => !pl.id.startsWith('demo-player-')).map((pl) => pl.id)
              );
              cleaned[k] = {
                ...b,
                players: b.players.filter((pl) => realPlayerIds.has(pl.id)),
                ratings: b.ratings.filter((r) => realPlayerIds.has(r.player_id)),
                auction_players: b.auction_players.filter((ap) => realPlayerIds.has(ap.player_id)),
                team_players: b.team_players.filter((tp) => realPlayerIds.has(tp.player_id)),
                bids: b.bids.filter((bd) => b.auction_players.some((ap) => ap.id === bd.auction_player_id && realPlayerIds.has(ap.player_id))),
              };
            }
            setAuctions(cleaned);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
          } else {
            setAuctions({});
            localStorage.setItem(STORAGE_KEY, JSON.stringify({}));
          }

          const savedRegs = localStorage.getItem(REGISTRATIONS_STORAGE_KEY);
          if (savedRegs) {
            const parsedRegs = (JSON.parse(savedRegs) as AuctionPlayerRegistration[]).filter(
              (rg) => !rg.id.startsWith('reg-demo-') && !rg.player_profile_id.startsWith('prof-demo-')
            );
            setRegistrations(parsedRegs);
            localStorage.setItem(REGISTRATIONS_STORAGE_KEY, JSON.stringify(parsedRegs));
          } else {
            setRegistrations([]);
            localStorage.setItem(REGISTRATIONS_STORAGE_KEY, JSON.stringify([]));
          }

          const savedMatches = localStorage.getItem(MATCHES_STORAGE_KEY);
          if (savedMatches) {
            setMatches(JSON.parse(savedMatches));
          }
        }

        const savedProfiles = localStorage.getItem(PROFILES_STORAGE_KEY);
        if (savedProfiles) {
          const parsedProfiles = (JSON.parse(savedProfiles) as PlayerProfileRecord[]).filter(
            (pr) => !pr.id.startsWith('prof-demo-')
          );
          setPlayerProfiles(parsedProfiles);
          localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(parsedProfiles));
        } else {
          const initProfiles = createInitialDemoProfiles();
          setPlayerProfiles(initProfiles);
          localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(initProfiles));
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
          const syncedProfiles = ev.data.payload as PlayerProfileRecord[];
          setPlayerProfiles(syncedProfiles);
          const photoByProfileId = new Map(syncedProfiles.map((p) => [p.id, p.profile_photo]));
          setAuctions((prev) => {
            const next: Record<string, AuctionBundle> = {};
            for (const [k, b] of Object.entries(prev)) {
              next[k] = {
                ...b,
                players: b.players.map((pl) =>
                  pl.player_profile_id && photoByProfileId.has(pl.player_profile_id)
                    ? { ...pl, avatar_url: photoByProfileId.get(pl.player_profile_id) ?? null }
                    : pl
                ),
              };
            }
            return next;
          });
        } else if (ev.data?.type === 'SYNC_REGISTRATIONS' && ev.data.payload) {
          setRegistrations(ev.data.payload);
        } else if (ev.data?.type === 'SYNC_MATCHES' && ev.data.payload) {
          setMatches(ev.data.payload);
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

  const pushRoomToServer = useCallback(
    async (bundle: AuctionBundle): Promise<void> => {
      const code = bundle.auction.room_code.trim().toUpperCase();
      if (!isDemoMode) {
        const sb = getSupabaseBrowserClient();
        if (sb) {
          const { error } = await sb.from('auction_room_states').upsert(
            {
              room_code: code,
              bundle,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'room_code' }
          );
          if (!error) return;
        }
      }
      await fetch('/api/room-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'upsert_bundle', bundle }),
      }).catch(() => {});
    },
    [isDemoMode]
  );

  const commitAuctions = useCallback((updater: (prev: Record<string, AuctionBundle>) => Record<string, AuctionBundle>) => {
    setAuctions((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        channelRef.current?.postMessage({ type: 'SYNC_AUCTIONS', payload: next });
        for (const [k, b] of Object.entries(next)) {
          if (prev[k] !== b) {
            void pushRoomToServer(b);
          }
        }
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, [pushRoomToServer]);

  const refreshPlayerProfilesFromPortal = useCallback(async () => {
    const applyProfiles = (realProfiles: PlayerProfileRecord[]) => {
      setPlayerProfiles(realProfiles);
      try {
        localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(realProfiles));
      } catch {
        // ignore
      }
      const photoByProfileId = new Map(realProfiles.map((p) => [p.id, p.profile_photo]));
      setAuctions((prev) => {
        let changed = false;
        const next: Record<string, AuctionBundle> = {};
        for (const [k, b] of Object.entries(prev)) {
          let bChanged = false;
          const players = b.players.map((pl) => {
            if (pl.player_profile_id && photoByProfileId.has(pl.player_profile_id)) {
              const newPhoto = photoByProfileId.get(pl.player_profile_id) ?? null;
              if (pl.avatar_url !== newPhoto) {
                bChanged = true;
                changed = true;
                return { ...pl, avatar_url: newPhoto };
              }
            }
            return pl;
          });
          next[k] = bChanged ? { ...b, players } : b;
        }
        return changed ? next : prev;
      });
    };

    if (!isDemoMode) {
      const sb = getSupabaseBrowserClient();
      if (sb) {
        const pubRes = await sb
          .from('player_profiles_public')
          .select('*')
          .order('created_at', { ascending: false });
        if (!pubRes.error && Array.isArray(pubRes.data)) {
          applyProfiles(pubRes.data as PlayerProfileRecord[]);
          return;
        }
        const { data, error } = await sb
          .from('player_profiles')
          .select('*')
          .order('created_at', { ascending: false });
        if (!error && Array.isArray(data)) {
          applyProfiles(data as PlayerProfileRecord[]);
        }
      }
      return;
    }

    try {
      const res = await fetch('/api/players', { cache: 'no-store' });
      const data = await res.json();
      if (data.ok && Array.isArray(data.profiles)) {
        const realProfiles = (data.profiles as PlayerProfileRecord[]).filter(
          (pr) => !pr.id.startsWith('prof-demo-')
        );
        applyProfiles(realProfiles);
      }
      if (data.ok && Array.isArray(data.matchStats)) {
        try {
          localStorage.setItem(MATCH_STATS_SHARED_KEY, JSON.stringify(data.matchStats));
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore network error
    }
  }, [isDemoMode]);

  useEffect(() => {
    if (!hydrated) return;
    refreshPlayerProfilesFromPortal();
  }, [hydrated, refreshPlayerProfilesFromPortal]);

  const removeRegisteredPlayerProfile = useCallback(
    async (profileId: string): Promise<ActionResult> => {
      if (isDemoMode) {
        try {
          const res = await fetch(`/api/players?id=${encodeURIComponent(profileId)}`, {
            method: 'DELETE',
          });
          const data = await res.json();
          if (!data.ok) {
            return { ok: false, error: data.error || 'Failed to remove player.' };
          }
        } catch {
          return { ok: false, error: 'Could not reach server to remove player.' };
        }
      } else {
        const sb = getSupabaseBrowserClient();
        if (sb) {
          const { data, error } = await sb
            .from('player_profiles')
            .delete()
            .eq('id', profileId)
            .select('id');
          if (error) return { ok: false, error: error.message };
          if (!data || data.length === 0) {
            return {
              ok: false,
              error:
                'Delete was blocked by Supabase RLS permissions. Run migration 011_allow_player_delete.sql in Supabase SQL Editor.',
            };
          }
        }
      }

      setPlayerProfiles((prev) => {
        const next = prev.filter((p) => p.id !== profileId);
        try {
          localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(next));
          channelRef.current?.postMessage({ type: 'SYNC_PROFILES', payload: next });
        } catch {
          // ignore
        }
        return next;
      });
      setRegistrations((prev) => {
        const next = prev.filter((r) => r.player_profile_id !== profileId);
        try {
          localStorage.setItem(REGISTRATIONS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      return { ok: true };
    },
    [isDemoMode]
  );

  const syncRoomFromServer = useCallback(async (code: string): Promise<AuctionBundle | null> => {
    const normalized = code.trim().toUpperCase();
    const applySyncedBundle = (remoteBundle: AuctionBundle) => {
      setAuctions((prev) => {
        const cur = prev[normalized];
        if (
          cur &&
          cur.auction.updated_at === remoteBundle.auction.updated_at &&
          cur.participants.length === remoteBundle.participants.length &&
          cur.bids.length === remoteBundle.bids.length &&
          cur.players.length === remoteBundle.players.length
        ) {
          return prev;
        }
        const next = { ...prev, [normalized]: remoteBundle };
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    };

    if (!isDemoMode) {
      const sb = getSupabaseBrowserClient();
      if (sb) {
        const { data, error } = await sb
          .from('auction_room_states')
          .select('bundle')
          .eq('room_code', normalized)
          .maybeSingle();
        if (!error && data?.bundle) {
          const remoteBundle = data.bundle as AuctionBundle;
          applySyncedBundle(remoteBundle);
          return remoteBundle;
        }
      }
    }

    try {
      const res = await fetch(`/api/room-sync?code=${encodeURIComponent(normalized)}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.ok && data.bundle) {
        applySyncedBundle(data.bundle as AuctionBundle);
        return data.bundle as AuctionBundle;
      }
    } catch {
      // ignore network errors
    }
    return null;
  }, [isDemoMode]);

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
          captain_participant_id: null,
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
        team_id: null,
        approval_status: 'approved' as const,
        is_ready: true,
        is_connected: true,
        last_seen_at: now,
        created_at: now,
      };

      const joinToken = `${uid('qr').replace('qr-', '')}${uid('cap').replace('cap-', '')}`;

      const bundle: AuctionBundle = {
        auction: {
          id: auctionId,
          room_code: code,
          join_token: joinToken,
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
        players: [],
        ratings: [],
        auction_players: [],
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
      await pushRoomToServer(bundle);
      return { ok: true, roomCode: code };
    },
    [commitAuctions, pushRoomToServer, user]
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

  const registerCaptainViaQR = useCallback(
    async (
      code: string,
      token: string,
      input: { fullName: string; mobile: string; teamId: string }
    ): Promise<ActionResult & { participantId?: string }> => {
      const normalized = code.trim().toUpperCase();
      const target = auctions[normalized];
      if (!target) return { ok: false, error: `Auction room "${normalized}" not found.` };
      if (target.auction.status !== 'lobby') {
        return { ok: false, error: 'Captain registration is closed because the auction has already started or ended.' };
      }
      if (target.auction.join_token && token !== target.auction.join_token) {
        return { ok: false, error: 'Invalid or expired QR registration token.' };
      }

      const cleanName = input.fullName.trim();
      const cleanMobile = input.mobile.trim();
      if (!cleanName) return { ok: false, error: 'Captain full name is required.' };
      if (!cleanMobile || cleanMobile.replace(/\D/g, '').length < 8) {
        return { ok: false, error: 'Please enter a valid mobile number (at least 8 digits).' };
      }

      const team = target.teams.find((t) => t.id === input.teamId);
      if (!team) return { ok: false, error: 'Selected team does not exist in this auction.' };
      if (team.captain_participant_id) {
        return { ok: false, error: `${team.name} already has an approved captain.` };
      }

      const dup = target.participants.some(
        (p) =>
          p.role !== 'host' &&
          (p.display_name.toLowerCase() === cleanName.toLowerCase() ||
            (p.mobile && p.mobile === cleanMobile))
      );
      if (dup) {
        return { ok: false, error: 'You are already registered as a captain in this auction.' };
      }

      const now = new Date().toISOString();
      const partId = uid('part');
      const guestUid = uid('cap');
      const newCaptain = {
        id: partId,
        auction_id: target.auction.id,
        user_id: guestUid,
        guest_token: guestUid,
        display_name: cleanName,
        mobile: cleanMobile,
        role: 'player' as const,
        team_id: null,
        requested_team_id: team.id,
        approval_status: 'pending' as const,
        is_ready: true,
        is_connected: true,
        last_seen_at: now,
        created_at: now,
      };

      if (isDemoMode) {
        try {
          await fetch('/api/room-sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'register_captain', code: normalized, participant: newCaptain }),
          });
        } catch {
          // fallback to local commit
        }
      }

      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b) return prev;
        if (b.participants.some((p) => p.id === partId)) return prev;
        return {
          ...prev,
          [normalized]: {
            ...b,
            participants: [...b.participants, newCaptain],
          },
        };
      });

      return { ok: true, roomCode: normalized, participantId: partId };
    },
    [auctions, commitAuctions, isDemoMode]
  );

  const approveCaptain = useCallback(
    async (code: string, participantId: string, teamId: string): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      const target = auctions[normalized];
      if (!target) return { ok: false, error: 'Auction not found.' };
      const team = target.teams.find((t) => t.id === teamId);
      if (!team) return { ok: false, error: 'Team not found.' };
      if (team.captain_participant_id && team.captain_participant_id !== participantId) {
        return { ok: false, error: `${team.name} already has an assigned captain.` };
      }

      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b) return prev;
        return {
          ...prev,
          [normalized]: {
            ...b,
            auction: { ...b.auction, updated_at: new Date().toISOString() },
            participants: b.participants.map((p) =>
              p.id === participantId
                ? { ...p, role: 'captain', team_id: teamId, requested_team_id: teamId, approval_status: 'approved' }
                : p
            ),
            teams: b.teams.map((t) => {
              if (t.id === teamId) return { ...t, captain_participant_id: participantId };
              if (t.captain_participant_id === participantId) return { ...t, captain_participant_id: null };
              return t;
            }),
          },
        };
      });
      return { ok: true };
    },
    [auctions, commitAuctions]
  );

  const rejectCaptain = useCallback(
    async (code: string, participantId: string): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b) return prev;
        return {
          ...prev,
          [normalized]: {
            ...b,
            auction: { ...b.auction, updated_at: new Date().toISOString() },
            participants: b.participants.filter((p) => p.id !== participantId),
            teams: b.teams.map((t) =>
              t.captain_participant_id === participantId ? { ...t, captain_participant_id: null } : t
            ),
          },
        };
      });
      return { ok: true };
    },
    [commitAuctions]
  );

  const reassignCaptainTeam = useCallback(
    async (code: string, participantId: string, newTeamId: string): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      const target = auctions[normalized];
      if (!target) return { ok: false, error: 'Auction not found.' };
      const team = target.teams.find((t) => t.id === newTeamId);
      if (!team) return { ok: false, error: 'Team not found.' };
      if (team.captain_participant_id && team.captain_participant_id !== participantId) {
        return { ok: false, error: `${team.name} already has a captain assigned.` };
      }

      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b) return prev;
        return {
          ...prev,
          [normalized]: {
            ...b,
            auction: { ...b.auction, updated_at: new Date().toISOString() },
            participants: b.participants.map((p) =>
              p.id === participantId ? { ...p, team_id: newTeamId, requested_team_id: newTeamId } : p
            ),
            teams: b.teams.map((t) => {
              if (t.id === newTeamId) return { ...t, captain_participant_id: participantId };
              if (t.captain_participant_id === participantId) return { ...t, captain_participant_id: null };
              return t;
            }),
          },
        };
      });
      return { ok: true };
    },
    [auctions, commitAuctions]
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

  const updateAuctionPlayerBasePrice = useCallback(
    async (code: string, playerId: string, basePrice: number): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      if (!Number.isFinite(basePrice) || basePrice <= 0) {
        return { ok: false, error: 'Base price must be greater than zero.' };
      }
      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b) return prev;
        return {
          ...prev,
          [normalized]: {
            ...b,
            auction: { ...b.auction, updated_at: new Date().toISOString() },
            players: b.players.map((pl) =>
              pl.id === playerId ? { ...pl, base_price: basePrice } : pl
            ),
          },
        };
      });
      return { ok: true };
    },
    [commitAuctions]
  );

  const setAuctionPlayersWithBasePrices = useCallback(
    async (
      code: string,
      items: Array<{ profileId: string; basePrice: number }>
    ): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      const target = auctions[normalized];
      if (!target) return { ok: false, error: 'Auction room not found.' };
      if (items.length === 0) {
        return { ok: false, error: 'Select at least 1 player before continuing.' };
      }

      // Deduplicate and validate every selected player has a base price > 0
      const seen = new Set<string>();
      const cleaned: Array<{ profileId: string; basePrice: number }> = [];
      for (const item of items) {
        if (seen.has(item.profileId)) continue;
        seen.add(item.profileId);
        if (!Number.isFinite(item.basePrice) || item.basePrice <= 0) {
          const prof = playerProfiles.find((p) => p.id === item.profileId);
          return {
            ok: false,
            error: `Enter a base price greater than ₹0 for ${prof?.full_name ?? 'every selected player'}.`,
          };
        }
        cleaned.push({ profileId: item.profileId, basePrice: Math.round(item.basePrice) });
      }

      const now = new Date().toISOString();
      const selectedProfileIds = new Set(cleaned.map((i) => i.profileId));

      commitAuctions((prev) => {
        const b = prev[normalized];
        if (!b) return prev;

        // Keep existing player records for still-selected profiles (update only their base_price),
        // drop unselected players that have not been sold, and add newly selected profiles.
        const soldPlayerIds = new Set(b.team_players.map((tp) => tp.player_id));
        const keptPlayers = b.players.filter(
          (pl) =>
            soldPlayerIds.has(pl.id) ||
            (pl.player_profile_id && selectedProfileIds.has(pl.player_profile_id))
        );

        const keptPlayerIds = new Set(keptPlayers.map((pl) => pl.id));
        const priceByProfileId = new Map(cleaned.map((i) => [i.profileId, i.basePrice]));

        let nextPlayers = keptPlayers.map((pl) =>
          pl.player_profile_id && priceByProfileId.has(pl.player_profile_id)
            ? { ...pl, base_price: priceByProfileId.get(pl.player_profile_id)! }
            : pl
        );
        let nextRatings = b.ratings.filter((r) => keptPlayerIds.has(r.player_id));
        let nextAps = b.auction_players.filter((ap) => keptPlayerIds.has(ap.player_id));
        let nextParticipants = [...b.participants];

        const alreadyProfileIds = new Set(
          nextPlayers.map((pl) => pl.player_profile_id).filter(Boolean) as string[]
        );

        for (const item of cleaned) {
          if (alreadyProfileIds.has(item.profileId)) continue;
          const profile = playerProfiles.find((p) => p.id === item.profileId);
          if (!profile) continue;

          const playerId = uid('player');
          const partId = uid('part');
          const mappedStyle: PlayingStyle =
            profile.playing_role === 'All-rounder' ? 'All-Rounder' : profile.playing_role;
          const hasRatings =
            profile.batting_rating != null ||
            profile.bowling_rating != null ||
            profile.fielding_rating != null;
          const bat = (profile.batting_rating ?? 7) * 10;
          const bowl = (profile.bowling_rating ?? 7) * 10;
          const field = (profile.fielding_rating ?? 7) * 10;
          const wk = (profile.wicketkeeping_rating ?? (profile.wicketkeeping ? 8 : 3)) * 10;
          const overall = computeOverall(bat, bowl, field, wk, mappedStyle);

          if (!nextParticipants.some((pt) => pt.user_id === profile.user_id)) {
            nextParticipants = [
              ...nextParticipants,
              {
                id: partId,
                auction_id: b.auction.id,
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
            ];
          }

          nextPlayers = [
            ...nextPlayers,
            {
              id: playerId,
              auction_id: b.auction.id,
              participant_id: partId,
              player_profile_id: profile.id,
              name: profile.full_name,
              avatar_url: profile.profile_photo,
              playing_style: mappedStyle,
              is_wicketkeeper: profile.wicketkeeping || mappedStyle === 'Wicketkeeper',
              base_price: item.basePrice,
              created_at: now,
            },
          ];

          if (hasRatings) {
            nextRatings = [
              ...nextRatings,
              {
                id: uid('rat'),
                player_id: playerId,
                auction_id: b.auction.id,
                batting: bat,
                bowling: bowl,
                fielding: field,
                wicketkeeping: wk,
                overall,
                rating_source: 'self',
                updated_at: now,
              },
            ];
          }

          nextAps = [
            ...nextAps,
            {
              id: uid('ap'),
              auction_id: b.auction.id,
              player_id: playerId,
              sort_order: nextAps.length,
              status: 'queued',
              current_bid: 0,
              highest_bidder_team_id: null,
              highest_bidder_participant_id: null,
              sold_price: null,
              sold_to_team_id: null,
              sold_at: null,
            },
          ];
        }

        return {
          ...prev,
          [normalized]: {
            ...b,
            auction: { ...b.auction, updated_at: now },
            participants: nextParticipants,
            players: nextPlayers,
            ratings: nextRatings,
            auction_players: nextAps.map((ap, idx) => ({ ...ap, sort_order: idx })),
          },
        };
      });

      return { ok: true };
    },
    [auctions, commitAuctions, playerProfiles]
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
      const missingPrice = target.players.find((pl) => !Number.isFinite(pl.base_price) || pl.base_price <= 0);
      if (missingPrice) {
        return {
          ok: false,
          error: `Set a valid base price (> ₹0) for ${missingPrice.name} before starting the auction.`,
        };
      }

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
        if (!b || b.auction.current_auction_player_id !== activeApId) return prev;
        const recheck = validateBid(b, teamId, participantId, amount);
        if (!recheck.ok) return prev;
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
        const liveActiveAp = b.auction_players.find(
          (ap) => ap.id === b.auction.current_auction_player_id && ap.status === 'active'
        );
        if (!liveActiveAp || liveActiveAp.id !== activeAp.id) return prev;

        const alreadyAssigned = b.team_players.some((tp) => tp.player_id === liveActiveAp.player_id);
        const liveIsSold =
          !forceUnsold &&
          !alreadyAssigned &&
          Boolean(liveActiveAp.highest_bidder_team_id) &&
          liveActiveAp.current_bid > 0;
        const liveWinningTeamId = liveIsSold ? liveActiveAp.highest_bidder_team_id! : null;
        const liveFinalPrice = liveIsSold ? liveActiveAp.current_bid : 0;

        const nextTeams =
          liveIsSold && liveWinningTeamId
            ? b.teams.map((t) =>
                t.id === liveWinningTeamId
                  ? { ...t, remaining_budget: Math.max(0, t.remaining_budget - liveFinalPrice) }
                  : t
              )
            : b.teams;

        const nextTeamPlayers =
          liveIsSold && liveWinningTeamId
            ? [
                ...b.team_players,
                {
                  id: uid('tp'),
                  auction_id: b.auction.id,
                  team_id: liveWinningTeamId,
                  player_id: liveActiveAp.player_id,
                  purchase_price: liveFinalPrice,
                  acquired_via: 'auction' as const,
                  created_at: now,
                },
              ]
            : b.team_players;

        const intermediateAps = b.auction_players.map((ap) =>
          ap.id === liveActiveAp.id
            ? {
                ...ap,
                status: liveIsSold || alreadyAssigned ? ('sold' as const) : ('unsold' as const),
                sold_price: liveIsSold ? liveFinalPrice : ap.sold_price,
                sold_to_team_id: liveIsSold ? liveWinningTeamId : ap.sold_to_team_id,
                sold_at: liveIsSold ? now : ap.sold_at,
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
                event_type: liveIsSold ? 'PLAYER_SOLD' : 'PLAYER_UNSOLD',
                payload: {
                  player_id: liveActiveAp.player_id,
                  team_id: liveWinningTeamId,
                  price: liveFinalPrice,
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

  const changeCurrentPlayer = useCallback(
    async (code: string, auctionPlayerId: string): Promise<ActionResult> => {
      const normalized = code.trim().toUpperCase();
      const target = auctions[normalized];
      if (!target) return { ok: false, error: 'Auction not found.' };
      const apTarget = target.auction_players.find((ap) => ap.id === auctionPlayerId);
      if (!apTarget || apTarget.status === 'sold') {
        return { ok: false, error: 'Selected player is already sold or unavailable.' };
      }

      const now = new Date().toISOString();
      const endsAt = new Date(Date.now() + target.settings.timer_seconds * 1000).toISOString();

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
              current_auction_player_id: auctionPlayerId,
              round_ends_at: endsAt,
              paused_remaining_ms: null,
              updated_at: now,
            },
            auction_players: b.auction_players.map((ap) => {
              if (ap.id === auctionPlayerId) {
                return {
                  ...ap,
                  status: 'active',
                  current_bid: 0,
                  highest_bidder_team_id: null,
                  highest_bidder_participant_id: null,
                };
              }
              if (ap.status === 'active') {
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
          },
        };
      });
      return { ok: true };
    },
    [auctions, commitAuctions]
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

  // ==========================================================================
  // LIVE MATCH SCORING
  // ==========================================================================

  const commitMatches = useCallback(
    (updater: (prev: Record<string, MatchBundle>) => Record<string, MatchBundle>) => {
      setMatches((prev) => {
        const next = updater(prev);
        try {
          localStorage.setItem(MATCHES_STORAGE_KEY, JSON.stringify(next));
          channelRef.current?.postMessage({ type: 'SYNC_MATCHES', payload: next });
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  const getMatchByCode = useCallback(
    (roomCode: string) => matches[roomCode.trim().toUpperCase()] ?? null,
    [matches]
  );

  const applyInningsRecalc = useCallback(
    (bundle: MatchBundle, inningsNum: 1 | 2, nextEvents: MatchScoringEvent[], auctionBundle: AuctionBundle): MatchBundle => {
      const targetInn = bundle.innings.find((i) => i.innings_number === inningsNum);
      if (!targetInn) return bundle;

      const recalc = recalculateInnings(
        targetInn,
        nextEvents,
        bundle.match.overs_per_innings,
        bundle.match.players_per_team
      );

      const nextInnings = bundle.innings.map((i) =>
        i.innings_number === inningsNum ? recalc.innings : i
      );
      const otherBat = bundle.batting_stats.filter((b) => b.innings_id !== targetInn.id);
      const otherBowl = bundle.bowling_stats.filter((bw) => bw.innings_id !== targetInn.id);
      const nextBat = [...otherBat, ...recalc.battingStats];
      const nextBowl = [...otherBowl, ...recalc.bowlingStats];

      let nextStatus = bundle.match.status;
      let nextResult = bundle.result;

      if (inningsNum === 1 && recalc.innings.is_completed && bundle.innings.length === 1) {
        nextStatus = 'innings_break';
      } else if (inningsNum === 2 && recalc.innings.is_completed) {
        nextStatus = 'completed';
        const inn1 = nextInnings.find((i) => i.innings_number === 1)!;
        nextResult = computeMatchResult(
          bundle.match,
          inn1,
          recalc.innings,
          nextBat,
          nextBowl,
          auctionBundle.teams,
          auctionBundle.players
        );
      }

      return {
        ...bundle,
        match: {
          ...bundle.match,
          status: nextStatus,
          updated_at: new Date().toISOString(),
        },
        innings: nextInnings,
        batting_stats: nextBat,
        bowling_stats: nextBowl,
        events: nextEvents,
        result: nextResult,
      };
    },
    []
  );

  const createMatchFromAuction = useCallback(
    async (roomCode: string, config: CreateMatchConfig): Promise<ActionResult> => {
      const normalized = roomCode.trim().toUpperCase();
      const auctionBundle = auctions[normalized];
      if (!auctionBundle) return { ok: false, error: 'Auction not found.' };

      const now = new Date().toISOString();
      const matchId = uid('match');
      const tossWonTeam1 = config.toss_winner_team_id === config.team1_id;
      const team1BatsFirst =
        (tossWonTeam1 && config.toss_decision === 'bat') ||
        (!tossWonTeam1 && config.toss_decision === 'bowl');

      const battingTeamId = team1BatsFirst ? config.team1_id : config.team2_id;
      const bowlingTeamId = team1BatsFirst ? config.team2_id : config.team1_id;

      const inn1Id = uid('inn');
      const inn1: MatchInnings = {
        id: inn1Id,
        match_id: matchId,
        innings_number: 1,
        batting_team_id: battingTeamId,
        bowling_team_id: bowlingTeamId,
        total_runs: 0,
        total_wickets: 0,
        legal_balls: 0,
        extras_wides: 0,
        extras_no_balls: 0,
        extras_byes: 0,
        extras_leg_byes: 0,
        extras_penalty: 0,
        target_runs: null,
        opening_striker_id: config.opening_striker_id,
        opening_non_striker_id: config.opening_non_striker_id,
        opening_bowler_id: config.opening_bowler_id,
        striker_player_id: config.opening_striker_id,
        non_striker_player_id: config.opening_non_striker_id,
        current_bowler_player_id: config.opening_bowler_id,
        needs_next_bowler: false,
        is_completed: false,
      };

      const initialBundle: MatchBundle = {
        match: {
          id: matchId,
          auction_id: auctionBundle.auction.id,
          room_code: normalized,
          match_name: config.match_name.trim() || auctionBundle.auction.match_name,
          format: config.format,
          overs_per_innings: config.overs_per_innings,
          players_per_team: config.players_per_team,
          team1_id: config.team1_id,
          team2_id: config.team2_id,
          toss_winner_team_id: config.toss_winner_team_id,
          toss_decision: config.toss_decision,
          status: 'live',
          current_innings_number: 1,
          host_user_id: user?.id ?? auctionBundle.auction.host_user_id,
          results_confirmed: false,
          created_at: now,
          updated_at: now,
        },
        scorers: [
          {
            id: uid('sc'),
            match_id: matchId,
            user_id: user?.id ?? null,
            display_name: user?.display_name || 'Host',
            role: 'host',
          },
        ],
        innings: [inn1],
        batting_stats: [
          {
            innings_id: inn1Id,
            player_id: config.opening_striker_id,
            runs: 0,
            balls_faced: 0,
            fours: 0,
            sixes: 0,
            is_out: false,
            dismissal_type: null,
            dismissed_by_bowler_id: null,
          },
          {
            innings_id: inn1Id,
            player_id: config.opening_non_striker_id,
            runs: 0,
            balls_faced: 0,
            fours: 0,
            sixes: 0,
            is_out: false,
            dismissal_type: null,
            dismissed_by_bowler_id: null,
          },
        ],
        bowling_stats: [
          {
            innings_id: inn1Id,
            player_id: config.opening_bowler_id,
            legal_balls: 0,
            maidens: 0,
            runs_conceded: 0,
            wickets: 0,
          },
        ],
        events: [],
        commentary: [
          {
            id: uid('cm'),
            match_id: matchId,
            innings_number: 1,
            event_id: null,
            over_ball: '0.0',
            text: `Match started! ${config.match_name} (${config.overs_per_innings} overs).`,
            is_manual: false,
            created_by: user?.display_name || 'Host',
            created_at: now,
          },
        ],
        result: null,
      };

      commitMatches((prev) => ({ ...prev, [normalized]: initialBundle }));
      return { ok: true, roomCode: normalized };
    },
    [auctions, commitMatches, user]
  );

  const recordDelivery = useCallback(
    async (roomCode: string, input: DeliveryInput): Promise<ActionResult> => {
      const normalized = roomCode.trim().toUpperCase();
      const mb = matches[normalized];
      const ab = auctions[normalized];
      if (!mb || !ab) return { ok: false, error: 'Match not found.' };
      if (mb.match.status !== 'live') return { ok: false, error: 'Match is not currently live.' };

      const inn = mb.innings.find((i) => i.innings_number === mb.match.current_innings_number);
      if (!inn || inn.is_completed) return { ok: false, error: 'Current innings is already completed.' };
      if (inn.needs_next_bowler) return { ok: false, error: 'Please select the next bowler for the new over.' };

      const isLegal = input.extra_type !== 'wide' && input.extra_type !== 'noball' && input.extra_type !== 'penalty';
      const nextLegalBalls = isLegal ? inn.legal_balls + 1 : inn.legal_balls;
      const overBall = formatOvers(nextLegalBalls);
      const now = new Date().toISOString();
      const evId = uid('ev');

      const newEvent: MatchScoringEvent = {
        id: evId,
        match_id: mb.match.id,
        innings_id: inn.id,
        sequence_no: mb.events.length + 1,
        over_number: Math.floor(inn.legal_balls / 6),
        ball_in_over: (inn.legal_balls % 6) + (isLegal ? 1 : 0),
        striker_id: inn.striker_player_id,
        non_striker_id: inn.non_striker_player_id,
        bowler_id: inn.current_bowler_player_id,
        runs_off_bat: input.runs_off_bat,
        extra_type: input.extra_type,
        extra_runs: input.extra_runs ?? 0,
        is_legal_delivery: isLegal,
        is_wicket: Boolean(input.is_wicket),
        wicket_type: input.wicket_type ?? null,
        outgoing_player_id: input.outgoing_player_id ?? null,
        incoming_player_id: input.incoming_player_id ?? null,
        recorded_by: user?.display_name || 'Scorer',
        edited_by: null,
        is_deleted: false,
        created_at: now,
        updated_at: now,
      };

      const strikerName = ab.players.find((p) => p.id === inn.striker_player_id)?.name ?? 'Batter';
      const bowlerName = ab.players.find((p) => p.id === inn.current_bowler_player_id)?.name ?? 'Bowler';
      const outgoingName = input.outgoing_player_id
        ? ab.players.find((p) => p.id === input.outgoing_player_id)?.name
        : undefined;

      const comm: MatchCommentary = {
        id: uid('cm'),
        match_id: mb.match.id,
        innings_number: inn.innings_number,
        event_id: evId,
        over_ball: overBall,
        text: generateBallCommentary(overBall, newEvent, strikerName, bowlerName, outgoingName),
        is_manual: false,
        created_by: user?.display_name || 'System',
        created_at: now,
      };

      commitMatches((prev) => {
        const cur = prev[normalized];
        if (!cur) return prev;
        const nextEvents = [...cur.events, newEvent];
        const updated = applyInningsRecalc(cur, inn.innings_number, nextEvents, ab);
        return {
          ...prev,
          [normalized]: {
            ...updated,
            commentary: [comm, ...cur.commentary],
          },
        };
      });

      return { ok: true };
    },
    [applyInningsRecalc, auctions, commitMatches, matches, user]
  );

  const undoLastDelivery = useCallback(
    async (roomCode: string): Promise<ActionResult> => {
      const normalized = roomCode.trim().toUpperCase();
      const mb = matches[normalized];
      const ab = auctions[normalized];
      if (!mb || !ab) return { ok: false, error: 'Match not found.' };

      const inn = mb.innings.find((i) => i.innings_number === mb.match.current_innings_number);
      if (!inn) return { ok: false, error: 'Innings not found.' };

      const activeForInn = mb.events.filter((e) => e.innings_id === inn.id && !e.is_deleted);
      if (activeForInn.length === 0) return { ok: false, error: 'No deliveries to undo.' };
      const lastEv = activeForInn[activeForInn.length - 1];

      commitMatches((prev) => {
        const cur = prev[normalized];
        if (!cur) return prev;
        const nextEvents = cur.events.map((e) =>
          e.id === lastEv.id ? { ...e, is_deleted: true, edited_by: user?.display_name || 'Host', updated_at: new Date().toISOString() } : e
        );
        const updated = applyInningsRecalc(cur, inn.innings_number, nextEvents, ab);
        return {
          ...prev,
          [normalized]: {
            ...updated,
            commentary: cur.commentary.filter((c) => c.event_id !== lastEv.id),
          },
        };
      });
      return { ok: true };
    },
    [applyInningsRecalc, auctions, commitMatches, matches, user]
  );

  const editScoringEvent = useCallback(
    async (roomCode: string, eventId: string, updates: Partial<DeliveryInput>): Promise<ActionResult> => {
      const normalized = roomCode.trim().toUpperCase();
      const mb = matches[normalized];
      const ab = auctions[normalized];
      if (!mb || !ab) return { ok: false, error: 'Match not found.' };

      const target = mb.events.find((e) => e.id === eventId);
      if (!target) return { ok: false, error: 'Event not found.' };
      const inn = mb.innings.find((i) => i.id === target.innings_id);
      if (!inn) return { ok: false, error: 'Innings not found.' };

      commitMatches((prev) => {
        const cur = prev[normalized];
        if (!cur) return prev;
        const nextEvents = cur.events.map((e) =>
          e.id === eventId
            ? {
                ...e,
                runs_off_bat: updates.runs_off_bat ?? e.runs_off_bat,
                extra_type: updates.extra_type !== undefined ? updates.extra_type : e.extra_type,
                extra_runs: updates.extra_runs ?? e.extra_runs,
                is_wicket: updates.is_wicket ?? e.is_wicket,
                edited_by: user?.display_name || 'Host',
                updated_at: new Date().toISOString(),
              }
            : e
        );
        const updated = applyInningsRecalc(cur, inn.innings_number, nextEvents, ab);
        return { ...prev, [normalized]: updated };
      });
      return { ok: true };
    },
    [applyInningsRecalc, auctions, commitMatches, matches, user]
  );

  const deleteScoringEvent = useCallback(
    async (roomCode: string, eventId: string): Promise<ActionResult> => {
      const normalized = roomCode.trim().toUpperCase();
      const mb = matches[normalized];
      const ab = auctions[normalized];
      if (!mb || !ab) return { ok: false, error: 'Match not found.' };

      const target = mb.events.find((e) => e.id === eventId);
      if (!target) return { ok: false, error: 'Event not found.' };
      const inn = mb.innings.find((i) => i.id === target.innings_id);
      if (!inn) return { ok: false, error: 'Innings not found.' };

      commitMatches((prev) => {
        const cur = prev[normalized];
        if (!cur) return prev;
        const nextEvents = cur.events.map((e) =>
          e.id === eventId
            ? { ...e, is_deleted: true, edited_by: user?.display_name || 'Host', updated_at: new Date().toISOString() }
            : e
        );
        const updated = applyInningsRecalc(cur, inn.innings_number, nextEvents, ab);
        return {
          ...prev,
          [normalized]: {
            ...updated,
            commentary: cur.commentary.filter((c) => c.event_id !== eventId),
          },
        };
      });
      return { ok: true };
    },
    [applyInningsRecalc, auctions, commitMatches, matches, user]
  );

  const selectNextBowler = useCallback(
    async (roomCode: string, bowlerPlayerId: string): Promise<ActionResult> => {
      const normalized = roomCode.trim().toUpperCase();
      commitMatches((prev) => {
        const cur = prev[normalized];
        if (!cur) return prev;
        return {
          ...prev,
          [normalized]: {
            ...cur,
            innings: cur.innings.map((i) =>
              i.innings_number === cur.match.current_innings_number
                ? { ...i, current_bowler_player_id: bowlerPlayerId, needs_next_bowler: false }
                : i
            ),
          },
        };
      });
      return { ok: true };
    },
    [commitMatches]
  );

  const swapStrike = useCallback(
    async (roomCode: string): Promise<ActionResult> => {
      const normalized = roomCode.trim().toUpperCase();
      commitMatches((prev) => {
        const cur = prev[normalized];
        if (!cur) return prev;
        return {
          ...prev,
          [normalized]: {
            ...cur,
            innings: cur.innings.map((i) =>
              i.innings_number === cur.match.current_innings_number
                ? {
                    ...i,
                    striker_player_id: i.non_striker_player_id,
                    non_striker_player_id: i.striker_player_id,
                  }
                : i
            ),
          },
        };
      });
      return { ok: true };
    },
    [commitMatches]
  );

  const startSecondInnings = useCallback(
    async (roomCode: string, strikerId: string, nonStrikerId: string, bowlerId: string): Promise<ActionResult> => {
      const normalized = roomCode.trim().toUpperCase();
      const mb = matches[normalized];
      if (!mb) return { ok: false, error: 'Match not found.' };
      const inn1 = mb.innings.find((i) => i.innings_number === 1);
      if (!inn1) return { ok: false, error: 'First innings not found.' };

      const inn2Id = uid('inn');
      const target = inn1.total_runs + 1;
      const inn2: MatchInnings = {
        id: inn2Id,
        match_id: mb.match.id,
        innings_number: 2,
        batting_team_id: inn1.bowling_team_id,
        bowling_team_id: inn1.batting_team_id,
        total_runs: 0,
        total_wickets: 0,
        legal_balls: 0,
        extras_wides: 0,
        extras_no_balls: 0,
        extras_byes: 0,
        extras_leg_byes: 0,
        extras_penalty: 0,
        target_runs: target,
        opening_striker_id: strikerId,
        opening_non_striker_id: nonStrikerId,
        opening_bowler_id: bowlerId,
        striker_player_id: strikerId,
        non_striker_player_id: nonStrikerId,
        current_bowler_player_id: bowlerId,
        needs_next_bowler: false,
        is_completed: false,
      };

      commitMatches((prev) => {
        const cur = prev[normalized];
        if (!cur) return prev;
        return {
          ...prev,
          [normalized]: {
            ...cur,
            match: { ...cur.match, status: 'live', current_innings_number: 2, updated_at: new Date().toISOString() },
            innings: [...cur.innings, inn2],
            batting_stats: [
              ...cur.batting_stats,
              { innings_id: inn2Id, player_id: strikerId, runs: 0, balls_faced: 0, fours: 0, sixes: 0, is_out: false, dismissal_type: null, dismissed_by_bowler_id: null },
              { innings_id: inn2Id, player_id: nonStrikerId, runs: 0, balls_faced: 0, fours: 0, sixes: 0, is_out: false, dismissal_type: null, dismissed_by_bowler_id: null },
            ],
            bowling_stats: [
              ...cur.bowling_stats,
              { innings_id: inn2Id, player_id: bowlerId, legal_balls: 0, maidens: 0, runs_conceded: 0, wickets: 0 },
            ],
            commentary: [
              {
                id: uid('cm'),
                match_id: cur.match.id,
                innings_number: 2,
                event_id: null,
                over_ball: '0.0',
                text: `2nd Innings started! Target is ${target} runs.`,
                is_manual: false,
                created_by: user?.display_name || 'Host',
                created_at: new Date().toISOString(),
              },
              ...cur.commentary,
            ],
          },
        };
      });
      return { ok: true };
    },
    [commitMatches, matches, user]
  );

  const endInningsEarly = useCallback(
    async (roomCode: string): Promise<ActionResult> => {
      const normalized = roomCode.trim().toUpperCase();
      const mb = matches[normalized];
      const ab = auctions[normalized];
      if (!mb || !ab) return { ok: false, error: 'Match not found.' };

      commitMatches((prev) => {
        const cur = prev[normalized];
        if (!cur) return prev;
        const curNum = cur.match.current_innings_number;
        const nextInnings = cur.innings.map((i) =>
          i.innings_number === curNum ? { ...i, is_completed: true, needs_next_bowler: false } : i
        );

        if (curNum === 1) {
          return {
            ...prev,
            [normalized]: {
              ...cur,
              match: { ...cur.match, status: 'innings_break', updated_at: new Date().toISOString() },
              innings: nextInnings,
            },
          };
        }

        const inn1 = nextInnings.find((i) => i.innings_number === 1)!;
        const inn2 = nextInnings.find((i) => i.innings_number === 2)!;
        const result = computeMatchResult(cur.match, inn1, inn2, cur.batting_stats, cur.bowling_stats, ab.teams, ab.players);

        return {
          ...prev,
          [normalized]: {
            ...cur,
            match: { ...cur.match, status: 'completed', updated_at: new Date().toISOString() },
            innings: nextInnings,
            result,
          },
        };
      });
      return { ok: true };
    },
    [auctions, commitMatches, matches]
  );

  const addManualCommentary = useCallback(
    async (roomCode: string, text: string): Promise<ActionResult> => {
      const normalized = roomCode.trim().toUpperCase();
      if (!text.trim()) return { ok: false, error: 'Commentary text is required.' };
      commitMatches((prev) => {
        const cur = prev[normalized];
        if (!cur) return prev;
        const inn = cur.innings.find((i) => i.innings_number === cur.match.current_innings_number);
        const overBall = inn ? formatOvers(inn.legal_balls) : '0.0';
        return {
          ...prev,
          [normalized]: {
            ...cur,
            commentary: [
              {
                id: uid('cm'),
                match_id: cur.match.id,
                innings_number: cur.match.current_innings_number,
                event_id: null,
                over_ball: overBall,
                text: `${overBall} – ${text.trim()}`,
                is_manual: true,
                created_by: user?.display_name || 'Scorer',
                created_at: new Date().toISOString(),
              },
              ...cur.commentary,
            ],
          },
        };
      });
      return { ok: true };
    },
    [commitMatches, user]
  );

  const setMatchScorerRole = useCallback(
    async (roomCode: string, displayName: string, role: MatchAccessRole): Promise<ActionResult> => {
      const normalized = roomCode.trim().toUpperCase();
      commitMatches((prev) => {
        const cur = prev[normalized];
        if (!cur) return prev;
        const exists = cur.scorers.some((s) => s.display_name.toLowerCase() === displayName.trim().toLowerCase());
        const nextScorers = exists
          ? cur.scorers.map((s) =>
              s.display_name.toLowerCase() === displayName.trim().toLowerCase() ? { ...s, role } : s
            )
          : [...cur.scorers, { id: uid('sc'), match_id: cur.match.id, user_id: null, display_name: displayName.trim(), role }];
        return { ...prev, [normalized]: { ...cur, scorers: nextScorers } };
      });
      return { ok: true };
    },
    [commitMatches]
  );

  const confirmMatchResult = useCallback(
    async (roomCode: string): Promise<ActionResult> => {
      const normalized = roomCode.trim().toUpperCase();
      const mb = matches[normalized];
      const ab = auctions[normalized];
      if (!mb || !ab || !mb.result) return { ok: false, error: 'Match result not ready.' };

      const now = new Date().toISOString();
      commitMatches((prev) => {
        const cur = prev[normalized];
        if (!cur || !cur.result) return prev;
        return {
          ...prev,
          [normalized]: {
            ...cur,
            match: { ...cur.match, results_confirmed: true, updated_at: now },
            result: {
              ...cur.result,
              confirmed_by: user?.display_name || 'Host',
              confirmed_at: now,
            },
          },
        };
      });

      // Sync verified match statistics to Player Portal shared storage (never overwrite existing verified records)
      try {
        const existingRaw = localStorage.getItem(MATCH_STATS_SHARED_KEY);
        const existingStats: Array<Record<string, unknown>> = existingRaw ? JSON.parse(existingRaw) : [];

        const newEntries: Array<Record<string, unknown>> = [];
        for (const player of ab.players) {
          if (!player.player_profile_id) continue;
          const uniqueId = `ms-${mb.match.id}-${player.player_profile_id}`;
          if (existingStats.some((e) => e.id === uniqueId)) continue;

          const bat = mb.batting_stats.filter((b) => b.player_id === player.id);
          const bowl = mb.bowling_stats.filter((bw) => bw.player_id === player.id);
          if (bat.length === 0 && bowl.length === 0) continue;

          const runsScored = bat.reduce((s, b) => s + b.runs, 0);
          const ballsFaced = bat.reduce((s, b) => s + b.balls_faced, 0);
          const wicketsTaken = bowl.reduce((s, bw) => s + bw.wickets, 0);
          const legalBalls = bowl.reduce((s, bw) => s + bw.legal_balls, 0);
          const oversBowled = Number(`${Math.floor(legalBalls / 6)}.${legalBalls % 6}`);
          const runsConceded = bowl.reduce((s, bw) => s + bw.runs_conceded, 0);

          newEntries.push({
            id: uniqueId,
            player_profile_id: player.player_profile_id,
            match_name: mb.match.match_name,
            match_date: now.slice(0, 10),
            runs_scored: runsScored,
            balls_faced: ballsFaced,
            wickets_taken: wicketsTaken,
            overs_bowled: oversBowled,
            runs_conceded: runsConceded,
            catches: 0,
            run_outs: 0,
            is_mom: mb.result.mom_player_id === player.id,
            verification_status: 'verified',
            created_at: now,
          });
        }

        if (newEntries.length > 0) {
          const merged = [...newEntries, ...existingStats];
          localStorage.setItem(MATCH_STATS_SHARED_KEY, JSON.stringify(merged));
          channelRef.current?.postMessage({ type: 'SYNC_MATCH_STATS', payload: merged });
        }
      } catch {
        // ignore storage errors
      }

      return { ok: true };
    },
    [auctions, commitMatches, matches, user]
  );

  const value = useMemo<AuctionStoreContextValue>(
    () => ({
      isDemoMode,
      user,
      auctions,
      matches,
      hydrated,
      isOnline,
      loginDemo,
      signInWithSupabase,
      signUpWithSupabase,
      logout,
      getAuctionByCode,
      syncRoomFromServer,
      pushRoomToServer,
      createAuction,
      joinAuction,
      registerCaptainViaQR,
      approveCaptain,
      rejectCaptain,
      reassignCaptainTeam,
      toggleReady,
      updateParticipantTeam,
      updateAuctionPlayerBasePrice,
      setAuctionPlayersWithBasePrices,
      removePlayer,
      startAuction,
      pauseAuction,
      resumeAuction,
      placeBid,
      finalizeCurrentPlayer,
      skipCurrentPlayer,
      changeCurrentPlayer,
      reauctionUnsold,
      undoLastSale,
      endAuction,
      runAutoDraft,
      resetDemoData,
      playerProfiles,
      registrations,
      refreshPlayerProfilesFromPortal,
      removeRegisteredPlayerProfile,
      getMyPlayerProfile,
      registerPlayerProfile,
      updatePlayerProfile,
      searchPublicPlayerProfiles,
      requestJoinAuctionWithProfile,
      approveRegistration,
      rejectRegistration,
      importRegisteredPlayers,
      getMatchByCode,
      createMatchFromAuction,
      recordDelivery,
      undoLastDelivery,
      editScoringEvent,
      deleteScoringEvent,
      selectNextBowler,
      swapStrike,
      startSecondInnings,
      endInningsEarly,
      addManualCommentary,
      setMatchScorerRole,
      confirmMatchResult,
    }),
    [
      isDemoMode,
      user,
      auctions,
      matches,
      hydrated,
      isOnline,
      loginDemo,
      signInWithSupabase,
      signUpWithSupabase,
      logout,
      getAuctionByCode,
      syncRoomFromServer,
      pushRoomToServer,
      createAuction,
      joinAuction,
      registerCaptainViaQR,
      approveCaptain,
      rejectCaptain,
      reassignCaptainTeam,
      toggleReady,
      updateParticipantTeam,
      updateAuctionPlayerBasePrice,
      setAuctionPlayersWithBasePrices,
      removePlayer,
      startAuction,
      pauseAuction,
      resumeAuction,
      placeBid,
      finalizeCurrentPlayer,
      skipCurrentPlayer,
      changeCurrentPlayer,
      reauctionUnsold,
      undoLastSale,
      endAuction,
      runAutoDraft,
      resetDemoData,
      playerProfiles,
      registrations,
      refreshPlayerProfilesFromPortal,
      removeRegisteredPlayerProfile,
      getMyPlayerProfile,
      registerPlayerProfile,
      updatePlayerProfile,
      searchPublicPlayerProfiles,
      requestJoinAuctionWithProfile,
      approveRegistration,
      rejectRegistration,
      importRegisteredPlayers,
      getMatchByCode,
      createMatchFromAuction,
      recordDelivery,
      undoLastDelivery,
      editScoringEvent,
      deleteScoringEvent,
      selectNextBowler,
      swapStrike,
      startSecondInnings,
      endInningsEarly,
      addManualCommentary,
      setMatchScorerRole,
      confirmMatchResult,
    ]
  );

  return <AuctionStoreContext.Provider value={value}>{children}</AuctionStoreContext.Provider>;
}

export function useAuctionStore(): AuctionStoreContextValue {
  const ctx = useContext(AuctionStoreContext);
  if (!ctx) throw new Error('useAuctionStore must be used inside AuctionStoreProvider');
  return ctx;
}
