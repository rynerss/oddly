import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { isPackPlayable, registerCustomPacks, unregisterCustomPack } from '@/content';
import { buildCustomPack, customPackId, MIN_CUSTOM_WORDS } from '@/content/custom';
import type { ContentPack } from '@/content/types';
import { makeTranslator, type Locale, type Translator } from '@/i18n';
import { laneForMode, createChallengeSession, type ChallengePayload } from '@/game/link';
import { laneMeta } from '@/game/modes';
import { applyRoundAction, createRound } from '@/game/rounds';
import { createRng, randomSeed, type Rng } from '@/game/random';
import {
  EMPTY_STATS,
  createSession,
  defaultSettings,
  recordRoundPlayed,
  type Stats,
} from '@/game/session';
import { setHapticsEnabled } from '@/platform/haptics';
import type { GameSettings, Lane, ModeId, Player, Round, RoundAction, Session } from '@/game/types';
import { themeNameForLane, type ThemeName } from '@/theme/tokens';

export interface Prefs {
  sound: boolean;
  haptics: boolean;
  bigType: boolean;
  locale: Locale;
  /** False until the player picks a language on first launch. */
  localeChosen: boolean;
}

const DEFAULT_PREFS: Prefs = { sound: true, haptics: true, bigType: false, locale: 'en', localeChosen: false };
const STORAGE_KEY = 'oddly:v1';
const CUSTOM_PACKS_KEY = 'oddly:custom-packs:v1';

interface Persisted {
  prefs: Prefs;
  stats: Stats;
}

interface GameApi {
  hydrated: boolean;
  prefs: Prefs;
  stats: Stats;
  customPacks: ContentPack[];
  saveCustomPack: (input: { title: string; words: string[] }) => string | null;
  deleteCustomPack: (id: string) => void;
  session: Session | null;
  round: Round | null;
  roundError: string | null;
  activeLane: Lane;
  themeName: ThemeName;
  t: Translator;
  canPlayMode: (mode: ModeId) => boolean;
  canUsePack: (pack: ContentPack) => boolean;
  seatLimit: (lane: Lane) => number;
  setActiveLane: (lane: Lane) => void;
  startGame: (input: { lane: Lane; mode: ModeId; players: Player[]; settings?: Partial<GameSettings>; seed?: number }) => boolean;
  startChallenge: (payload: ChallengePayload) => boolean;
  updatePlayers: (players: Player[]) => void;
  updateSettings: (patch: Partial<GameSettings>) => void;
  dispatch: (action: RoundAction) => void;
  nextRound: () => boolean;
  endSession: () => void;
  setPref: (patch: Partial<Prefs>) => void;
  clearData: () => Promise<void>;
}

const GameContext = createContext<GameApi | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [stats, setStats] = useState<Stats>(EMPTY_STATS);
  const [customPacks, setCustomPacks] = useState<ContentPack[]>([]);
  const [session, setSession] = useState<Session | null>(null);
  const [round, setRound] = useState<Round | null>(null);
  const [roundError, setRoundError] = useState<string | null>(null);
  const [activeLane, setActiveLaneState] = useState<Lane>('friends');
  const roundRef = useRef<Round | null>(null);
  const sessionRef = useRef<Session | null>(null);

  // Keep the ref in sync after commit so dispatch() always reads the latest round.
  useEffect(() => {
    roundRef.current = round;
  }, [round]);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw && !cancelled) {
          const parsed = JSON.parse(raw) as Partial<Persisted>;
          setPrefs({ ...DEFAULT_PREFS, ...parsed.prefs, localeChosen: true });
          setStats({
            ...EMPTY_STATS,
            ...parsed.stats,
            modeRounds: { ...(parsed.stats?.modeRounds ?? {}) },
            totalPoints: parsed.stats?.totalPoints ?? 0,
            bestStreak: parsed.stats?.bestStreak ?? 0,
          });
        }
        const rawPacks = await AsyncStorage.getItem(CUSTOM_PACKS_KEY);
        if (rawPacks && !cancelled) {
          const packs = JSON.parse(rawPacks) as ContentPack[];
          if (Array.isArray(packs)) {
            registerCustomPacks(packs);
            setCustomPacks(packs);
          }
        }
      } catch {
        // Corrupt or unavailable storage falls back to defaults.
      } finally {
        if (!cancelled) setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const payload: Persisted = { prefs, stats };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload)).catch(() => {});
  }, [hydrated, prefs, stats]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(CUSTOM_PACKS_KEY, JSON.stringify(customPacks)).catch(() => {});
  }, [hydrated, customPacks]);

  useEffect(() => {
    setHapticsEnabled(prefs.haptics);
  }, [prefs.haptics]);

  const t = useMemo(() => makeTranslator(prefs.locale), [prefs.locale]);

  const beginRound = useCallback((base: Session, rng: Rng) => {
    try {
      const created = createRound(base, rng);
      const withUsed: Session = {
        ...base,
        usedItemIds: Array.from(new Set([...base.usedItemIds, ...created.sourceIds])),
      };
      setSession(withUsed);
      setRound(created);
      setRoundError(null);
      setActiveLaneState(base.lane);
      return true;
    } catch {
      setRound(null);
      setRoundError('errors.roundBody');
      setSession(base);
      return false;
    }
  }, []);

  const startGame = useCallback<GameApi['startGame']>(
    (input) => {
      const seed = input.seed ?? randomSeed();
      const nextSession = createSession({
        lane: input.lane,
        mode: input.mode,
        players: input.players,
        settings: input.settings,
        seed,
      });
      return beginRound(nextSession, createRng(seed));
    },
    [beginRound],
  );

  const startChallenge = useCallback<GameApi['startChallenge']>(
    (payload) => {
      const challengeSession = createChallengeSession(payload);
      return beginRound(challengeSession, createRng(payload.seed));
    },
    [beginRound],
  );

  const commitRound = useCallback((next: Round, from: Session) => {
    setSession((current) =>
      current
        ? {
            ...current,
            players: current.players.map((player) => ({
              ...player,
              score: player.score + (next.points[player.id] ?? 0),
            })),
          }
        : current,
    );
    const pointsScored = Object.values(next.points).reduce((sum, value) => sum + value, 0);
    setStats((current) => recordRoundPlayed(current, from, Date.now(), next.roundNumber === 1, pointsScored));
  }, []);

  const saveCustomPack = useCallback<GameApi['saveCustomPack']>((input) => {
    if (input.words.length < MIN_CUSTOM_WORDS) return null;
    const id = customPackId(Date.now().toString(36) + customPacks.length);
    const pack = buildCustomPack({ id, title: input.title, words: input.words });
    registerCustomPacks([pack]);
    setCustomPacks((current) => [pack, ...current.filter((entry) => entry.id !== pack.id)]);
    return pack.id;
  }, [customPacks.length]);

  const deleteCustomPack = useCallback<GameApi['deleteCustomPack']>((id) => {
    unregisterCustomPack(id);
    setCustomPacks((current) => current.filter((entry) => entry.id !== id));
  }, []);

  const dispatch = useCallback<GameApi['dispatch']>(
    (action) => {
      const current = roundRef.current;
      const currentSession = sessionRef.current;
      if (!current || !currentSession) return;
      const next = applyRoundAction(current, action, currentSession);
      if (next === current) return;
      setRound(next);
      if (next.finished && !current.finished) {
        commitRound(next, currentSession);
      }
    },
    [commitRound],
  );

  const nextRound = useCallback(() => {
    if (!session) return false;
    const base = { ...session, roundNumber: session.roundNumber + 1 };
    let created: Round | null = null;
    try {
      created = createRound(base, createRng(randomSeed()));
    } catch {
      return beginRound(base, createRng(randomSeed()));
    }
    const withUsed: Session = {
      ...base,
      usedItemIds: Array.from(new Set([...base.usedItemIds, ...created.sourceIds])),
    };
    setSession(withUsed);
    setRound(created);
    setRoundError(null);
    return true;
  }, [session, beginRound]);

  const endSession = useCallback(() => {
    setSession(null);
    setRound(null);
    setRoundError(null);
  }, []);

  const clearData = useCallback(async () => {
    for (const pack of customPacks) unregisterCustomPack(pack.id);
    setCustomPacks([]);
    setPrefs(DEFAULT_PREFS);
    setStats(EMPTY_STATS);
    setSession(null);
    setRound(null);
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore unavailable storage.
    }
  }, [customPacks]);

  const api = useMemo<GameApi>(
    () => ({
      hydrated,
      prefs,
      stats,
      customPacks,
      saveCustomPack,
      deleteCustomPack,
      session,
      round,
      roundError,
      activeLane: session?.lane ?? activeLane,
      themeName: themeNameForLane(session?.lane ?? activeLane),
      t,
      // The game is payless: every available mode, pack and seat is free.
      // (Coming-soon modes stay inert via `available: false` in modes.ts.)
      canPlayMode: () => true,
      canUsePack: () => true,
      seatLimit: (lane) => laneMeta(lane).maxPlayers,
      setActiveLane: setActiveLaneState,
      startGame,
      startChallenge,
      updatePlayers: (players) =>
        setSession((current) => (current ? { ...current, players } : current)),
      updateSettings: (patch) =>
        setSession((current) =>
          current ? { ...current, settings: { ...current.settings, ...patch } } : current,
        ),
      dispatch,
      nextRound,
      endSession,
      setPref: (patch) => setPrefs((current) => ({ ...current, ...patch })),
      clearData,
    }),
    [
      hydrated,
      prefs,
      stats,
      customPacks,
      saveCustomPack,
      deleteCustomPack,
      session,
      round,
      roundError,
      activeLane,
      t,
      startGame,
      startChallenge,
      dispatch,
      nextRound,
      endSession,
      clearData,
    ],
  );

  return <GameContext.Provider value={api}>{children}</GameContext.Provider>;
}

export function useGame(): GameApi {
  const value = useContext(GameContext);
  if (!value) throw new Error('useGame must be used inside GameProvider');
  return value;
}

export { defaultSettings, laneForMode, isPackPlayable };
