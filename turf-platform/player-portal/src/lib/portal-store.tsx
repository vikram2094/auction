'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppUser,
  BattingStyle,
  BowlingStyle,
  PlayerMatchStatistic,
  PlayerPerformanceSummary,
  PlayerProfileRecord,
  PlayerRankingEntry,
  PlayingExperience,
  PortalPlayingRole,
  PreferredPosition,
} from '../../../shared/database-types';
import {
  computePlayerPerformance,
  computeRankings,
} from '../../../shared/shared-utilities';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';

const PROFILES_KEY = 'turf_auction_player_profiles_v1';
const MATCH_STATS_KEY = 'turf_platform_match_stats_v1';
const USER_KEY = 'turf_portal_user_v1';
const CHANNEL_NAME = 'turf_auction_sync';

export interface RegisterProfileInput {
  full_name: string;
  profile_photo: string | null;
  age: number | null;
  mobile: string;
  email: string | null;
  city: string;
  playing_role: PortalPlayingRole;
  batting_style: BattingStyle;
  bowling_style: BowlingStyle;
  preferred_position: PreferredPosition;
  wicketkeeping: boolean;
  experience: PlayingExperience;
  batting_rating: number | null;
  bowling_rating: number | null;
  fielding_rating: number | null;
  wicketkeeping_rating: number | null;
  auction_base_price?: number | null;
}

export interface LogMatchInput {
  match_name: string;
  match_date: string;
  runs_scored: number;
  balls_faced: number;
  wickets_taken: number;
  overs_bowled: number;
  runs_conceded: number;
  catches: number;
  run_outs: number;
  is_mom: boolean;
}

interface ActionResult {
  ok: boolean;
  error?: string;
  playerId?: string;
}

interface PortalContextValue {
  isDemoMode: boolean;
  hydrated: boolean;
  user: AppUser | null;
  profiles: PlayerProfileRecord[];
  matchStats: PlayerMatchStatistic[];
  rankings: PlayerRankingEntry[];
  myProfile: PlayerProfileRecord | null;
  myPerformance: PlayerPerformanceSummary | null;
  loginDemo: (name: string) => void;
  signInSupabase: (email: string, password: string) => Promise<ActionResult>;
  signUpSupabase: (email: string, password: string, name: string) => Promise<ActionResult>;
  logout: () => Promise<void>;
  registerProfile: (input: RegisterProfileInput) => Promise<ActionResult>;
  updateProfile: (profileId: string, updates: Partial<RegisterProfileInput>) => Promise<ActionResult>;
  logMatchPerformance: (input: LogMatchInput) => Promise<ActionResult>;
  getPerformanceFor: (profileId: string) => PlayerPerformanceSummary;
}

const PortalContext = createContext<PortalContextValue | null>(null);

function uid(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function generatePlayerId(): string {
  return `TA-${Math.floor(1000 + Math.random() * 9000)}`;
}

function defaultDemoProfiles(): PlayerProfileRecord[] {
  return [];
}

export function PortalStoreProvider({ children }: { children: React.ReactNode }) {
  const isDemoMode = !isSupabaseConfigured();
  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState<AppUser | null>(null);
  const [profiles, setProfiles] = useState<PlayerProfileRecord[]>([]);
  const [matchStats, setMatchStats] = useState<PlayerMatchStatistic[]>([]);
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    const hydrate = () => {
      try {
        const u = localStorage.getItem(USER_KEY);
        if (u) {
          const parsedUser = JSON.parse(u) as AppUser;
          if (parsedUser.id === 'demo-user-p1') {
            localStorage.removeItem(USER_KEY);
            setUser(null);
          } else {
            setUser(parsedUser);
          }
        }

        const p = localStorage.getItem(PROFILES_KEY);
        if (p) {
          const cleanedProfiles = (JSON.parse(p) as PlayerProfileRecord[]).filter(
            (pr) => !pr.id.startsWith('prof-demo-')
          );
          setProfiles(cleanedProfiles);
          localStorage.setItem(PROFILES_KEY, JSON.stringify(cleanedProfiles));
        } else {
          const initP = defaultDemoProfiles();
          setProfiles(initP);
          localStorage.setItem(PROFILES_KEY, JSON.stringify(initP));
        }

        const m = localStorage.getItem(MATCH_STATS_KEY);
        if (m) {
          const cleanedStats = (JSON.parse(m) as PlayerMatchStatistic[]).filter(
            (ms) => !ms.player_profile_id.startsWith('prof-demo-')
          );
          setMatchStats(cleanedStats);
          localStorage.setItem(MATCH_STATS_KEY, JSON.stringify(cleanedStats));
        } else {
          setMatchStats([]);
          localStorage.setItem(MATCH_STATS_KEY, JSON.stringify([]));
        }

        // Sync real registered players from Supabase (when configured) or local API
        const sb = getSupabaseClient();
        if (sb) {
          sb.auth.getUser().then(({ data }) => {
            if (data.user) {
              setUser({
                id: data.user.id,
                email: data.user.email,
                display_name:
                  (data.user.user_metadata?.display_name as string) ||
                  data.user.email?.split('@')[0] ||
                  'Player',
                is_demo: false,
              });
            }
          });
          sb.from('player_profiles')
            .select('*')
            .order('created_at', { ascending: false })
            .then(({ data, error }) => {
              if (!error && Array.isArray(data)) {
                setProfiles(data as PlayerProfileRecord[]);
                try {
                  localStorage.setItem(PROFILES_KEY, JSON.stringify(data));
                } catch {
                  // ignore
                }
              }
            });
        } else {
          fetch('/api/players', { cache: 'no-store' })
            .then((r) => r.json())
            .then((d) => {
              if (d.ok && Array.isArray(d.profiles)) {
                const realP = (d.profiles as PlayerProfileRecord[]).filter(
                  (pr) => !pr.id.startsWith('prof-demo-')
                );
                setProfiles(realP);
                localStorage.setItem(PROFILES_KEY, JSON.stringify(realP));
              }
              if (d.ok && Array.isArray(d.matchStats)) {
                const realM = (d.matchStats as PlayerMatchStatistic[]).filter(
                  (ms) => !ms.player_profile_id.startsWith('prof-demo-')
                );
                setMatchStats(realM);
                localStorage.setItem(MATCH_STATS_KEY, JSON.stringify(realM));
              }
            })
            .catch(() => {});
        }
      } catch {
        setProfiles([]);
        setMatchStats([]);
      } finally {
        setHydrated(true);
      }
    };

    const t = setTimeout(hydrate, 0);

    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.onmessage = (ev) => {
        if (ev.data?.type === 'SYNC_PROFILES' && ev.data.payload) {
          setProfiles(ev.data.payload);
        } else if (ev.data?.type === 'SYNC_MATCH_STATS' && ev.data.payload) {
          setMatchStats(ev.data.payload);
        }
      };
      channelRef.current = ch;
      return () => {
        clearTimeout(t);
        ch.close();
      };
    }

    return () => clearTimeout(t);
  }, []);

  const commitProfiles = useCallback(
    (updater: (prev: PlayerProfileRecord[]) => PlayerProfileRecord[]) => {
      setProfiles((prev) => {
        const next = updater(prev);
        try {
          localStorage.setItem(PROFILES_KEY, JSON.stringify(next));
          channelRef.current?.postMessage({ type: 'SYNC_PROFILES', payload: next });
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  const commitMatches = useCallback(
    (updater: (prev: PlayerMatchStatistic[]) => PlayerMatchStatistic[]) => {
      setMatchStats((prev) => {
        const next = updater(prev);
        try {
          localStorage.setItem(MATCH_STATS_KEY, JSON.stringify(next));
          channelRef.current?.postMessage({ type: 'SYNC_MATCH_STATS', payload: next });
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  const loginDemo = useCallback((name: string) => {
    const nextUser: AppUser = {
      id: uid('user'),
      display_name: name.trim() || 'Turf Player',
      is_demo: true,
    };
    setUser(nextUser);
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    } catch {
      // ignore
    }
  }, []);

  const signInSupabase = useCallback(async (email: string, password: string): Promise<ActionResult> => {
    const sb = getSupabaseClient();
    if (!sb) return { ok: false, error: 'Supabase not configured.' };
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: error.message };
    if (data.user) {
      setUser({
        id: data.user.id,
        email: data.user.email,
        display_name:
          (data.user.user_metadata?.display_name as string) ||
          data.user.email?.split('@')[0] ||
          'Player',
        is_demo: false,
      });
    }
    return { ok: true };
  }, []);

  const signUpSupabase = useCallback(
    async (email: string, password: string, name: string): Promise<ActionResult> => {
      const sb = getSupabaseClient();
      if (!sb) return { ok: false, error: 'Supabase not configured.' };
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: { data: { display_name: name } },
      });
      if (error) return { ok: false, error: error.message };
      if (data.user) {
        setUser({
          id: data.user.id,
          email: data.user.email,
          display_name: name.trim() || data.user.email?.split('@')[0] || 'Player',
          is_demo: false,
        });
      }
      return { ok: true };
    },
    []
  );

  const logout = useCallback(async () => {
    const sb = getSupabaseClient();
    if (sb) await sb.auth.signOut();
    setUser(null);
    try {
      localStorage.removeItem(USER_KEY);
    } catch {
      // ignore
    }
  }, []);

  const myProfile = useMemo(() => {
    if (!user) return null;
    const byUid = profiles.find((p) => p.user_id === user.id);
    if (byUid) return byUid;
    const cleanName = user.display_name?.trim().toLowerCase();
    if (cleanName) {
      return profiles.find((p) => p.full_name.trim().toLowerCase() === cleanName) ?? null;
    }
    return null;
  }, [profiles, user]);

  const registerProfile = useCallback(
    async (input: RegisterProfileInput): Promise<ActionResult> => {
      if (!input.full_name.trim()) return { ok: false, error: 'Full name is required.' };
      if (!input.mobile.trim()) return { ok: false, error: 'Mobile number is required.' };
      if (input.auction_base_price != null && (!Number.isFinite(input.auction_base_price) || input.auction_base_price <= 0)) {
        return { ok: false, error: 'Auction base price must be a positive number greater than ₹0.' };
      }

      const activeUid = user?.id ?? uid('user');
      if (!user) {
        const nextUser: AppUser = {
          id: activeUid,
          display_name: input.full_name.trim() || 'Turf Player',
          email: input.email?.trim() || null,
          is_demo: true,
        };
        setUser(nextUser);
        try {
          localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
        } catch {
          // ignore
        }
      }

      if (profiles.some((p) => p.user_id === activeUid)) {
        return { ok: false, error: 'You already have a player profile.' };
      }

      let playerId = generatePlayerId();
      while (profiles.some((p) => p.player_id === playerId)) {
        playerId = generatePlayerId();
      }

      const now = new Date().toISOString();
      const rec: PlayerProfileRecord = {
        id: uid('prof'),
        user_id: activeUid,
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
        auction_base_price:
          input.auction_base_price != null && input.auction_base_price > 0
            ? Math.round(input.auction_base_price)
            : null,
        created_at: now,
        updated_at: now,
      };

      if (!isDemoMode) {
        const sb = getSupabaseClient();
        if (sb) {
          const { data: authData } = await sb.auth.getUser().catch(() => ({ data: { user: null } }));
          const authUser = authData.user;
          const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
          const guestUserId =
            authUser?.id ??
            (isUuid.test(activeUid) ? activeUid : null) ??
            (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
              ? crypto.randomUUID()
              : null);

          const payload = {
            user_id: guestUserId,
            player_id: rec.player_id,
            full_name: rec.full_name,
            profile_photo: rec.profile_photo,
            age: rec.age,
            mobile: rec.mobile,
            email: rec.email,
            city: rec.city,
            playing_role: rec.playing_role,
            batting_style: rec.batting_style,
            bowling_style: rec.bowling_style,
            preferred_position: rec.preferred_position,
            wicketkeeping: rec.wicketkeeping,
            experience: rec.experience,
            batting_rating: rec.batting_rating,
            bowling_rating: rec.bowling_rating,
            fielding_rating: rec.fielding_rating,
            wicketkeeping_rating: rec.wicketkeeping_rating,
            auction_base_price: rec.auction_base_price ?? null,
          };
          const { data: inserted, error: insErr } = await sb
            .from('player_profiles')
            .insert(payload)
            .select()
            .single();
          if (insErr) {
            return { ok: false, error: insErr.message };
          }
          if (inserted) {
            const saved = inserted as PlayerProfileRecord;
            if (!authUser && saved.user_id) {
              const guestUser: AppUser = {
                id: saved.user_id,
                display_name: saved.full_name,
                email: saved.email,
                is_demo: true,
              };
              setUser(guestUser);
              try {
                localStorage.setItem(USER_KEY, JSON.stringify(guestUser));
              } catch {
                // ignore
              }
            }
            commitProfiles((prev) => [saved, ...prev]);
            return { ok: true, playerId: saved.player_id };
          }
        }
      }

      commitProfiles((prev) => [rec, ...prev]);
      if (isDemoMode) {
        fetch('/api/players', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'upsert_profile', profile: rec }),
        }).catch(() => {});
      }
      return { ok: true, playerId };
    },
    [commitProfiles, isDemoMode, profiles, user]
  );

  const updateProfile = useCallback(
    async (profileId: string, updates: Partial<RegisterProfileInput>): Promise<ActionResult> => {
      const target = profiles.find((p) => p.id === profileId);
      if (!target) return { ok: false, error: 'Profile not found.' };
      if (user && target.user_id !== user.id) {
        return { ok: false, error: 'You can only edit your own profile.' };
      }
      if (
        updates.auction_base_price !== undefined &&
        updates.auction_base_price !== null &&
        (!Number.isFinite(updates.auction_base_price) || updates.auction_base_price <= 0)
      ) {
        return { ok: false, error: 'Auction base price must be greater than ₹0.' };
      }
      const updatedRec: PlayerProfileRecord = {
        ...target,
        ...updates,
        auction_base_price:
          updates.auction_base_price !== undefined
            ? updates.auction_base_price != null
              ? Math.round(updates.auction_base_price)
              : null
            : target.auction_base_price ?? null,
        updated_at: new Date().toISOString(),
      };
      if (!isDemoMode) {
        const sb = getSupabaseClient();
        if (sb) {
          const { error: updErr } = await sb
            .from('player_profiles')
            .update({
              ...updates,
              auction_base_price: updatedRec.auction_base_price ?? null,
              updated_at: updatedRec.updated_at,
            })
            .eq('id', profileId);
          if (updErr) return { ok: false, error: updErr.message };
        }
      }
      commitProfiles((prev) => prev.map((p) => (p.id === profileId ? updatedRec : p)));
      if (isDemoMode) {
        fetch('/api/players', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'upsert_profile', profile: updatedRec }),
        }).catch(() => {});
      }
      return { ok: true };
    },
    [commitProfiles, isDemoMode, profiles, user]
  );

  const logMatchPerformance = useCallback(
    async (input: LogMatchInput): Promise<ActionResult> => {
      if (!myProfile) return { ok: false, error: 'Create your player profile first.' };
      if (!input.match_name.trim()) return { ok: false, error: 'Match name is required.' };

      const record: PlayerMatchStatistic = {
        id: uid('ms'),
        player_profile_id: myProfile.id,
        match_name: input.match_name.trim(),
        match_date: input.match_date,
        runs_scored: input.runs_scored,
        balls_faced: input.balls_faced,
        wickets_taken: input.wickets_taken,
        overs_bowled: input.overs_bowled,
        runs_conceded: input.runs_conceded,
        catches: input.catches,
        run_outs: input.run_outs,
        is_mom: input.is_mom,
        verification_status: 'pending',
        created_at: new Date().toISOString(),
      };
      commitMatches((prev) => [record, ...prev]);
      if (isDemoMode) {
        fetch('/api/players', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'add_match_stat', stat: record }),
        }).catch(() => {});
      }
      return { ok: true };
    },
    [commitMatches, isDemoMode, myProfile]
  );

  const rankings = useMemo(() => computeRankings(profiles, matchStats), [profiles, matchStats]);

  const getPerformanceFor = useCallback(
    (profileId: string) => computePlayerPerformance(profileId, matchStats),
    [matchStats]
  );

  const myPerformance = useMemo(
    () => (myProfile ? computePlayerPerformance(myProfile.id, matchStats) : null),
    [myProfile, matchStats]
  );

  const value = useMemo<PortalContextValue>(
    () => ({
      isDemoMode,
      hydrated,
      user,
      profiles,
      matchStats,
      rankings,
      myProfile,
      myPerformance,
      loginDemo,
      signInSupabase,
      signUpSupabase,
      logout,
      registerProfile,
      updateProfile,
      logMatchPerformance,
      getPerformanceFor,
    }),
    [
      isDemoMode,
      hydrated,
      user,
      profiles,
      matchStats,
      rankings,
      myProfile,
      myPerformance,
      loginDemo,
      signInSupabase,
      signUpSupabase,
      logout,
      registerProfile,
      updateProfile,
      logMatchPerformance,
      getPerformanceFor,
    ]
  );

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

export function usePortalStore(): PortalContextValue {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error('usePortalStore must be used inside PortalStoreProvider');
  return ctx;
}

