import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { isPackPlayable } from '@/content';
import type { ContentPack } from '@/content/types';
import { makeTranslator, type Locale, type Translator } from '@/i18n';
import { laneForMode, createChallengeSession, createInviteSession, type ChallengePayload, type InvitePayload } from '@/game/link';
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
import { createOnlineClient, getStoredGuest, multiplayerUrl, storeGuest, type OnlineClient } from '@/platform/online';
import type { RoomSnapshot, ServerMessage } from '@/game/protocol';
import { canPlayerAct } from '@/game/protocol';
import type { GameSettings, Lane, ModeId, Player, Round, RoundAction, Session } from '@/game/types';
import { themeNameForLane, type ThemeName } from '@/theme/tokens';

export interface Prefs {
  sound: boolean;
  haptics: boolean;
  bigType: boolean;
  locale: Locale;
}

const DEFAULT_PREFS: Prefs = { sound: true, haptics: true, bigType: false, locale: 'en' };
const STORAGE_KEY = 'oddly:v1';

interface Persisted {
  prefs: Prefs;
  stats: Stats;
}

interface GameApi {
  hydrated: boolean;
  prefs: Prefs;
  stats: Stats;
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
  /** Host: deal a seeded round from setup players, then invite others by QR. */
  startInviteGame: (input: { lane: Lane; mode: ModeId; players: Player[]; settings?: Partial<GameSettings> }) => boolean;
  /** Joiner: rebuild the host's round locally from a scanned/pasted invite. */
  joinInvite: (payload: InvitePayload, mySeatIndex: number | null) => boolean;
  setMySeat: (index: number | null) => void;
  updatePlayers: (players: Player[]) => void;
  updateSettings: (patch: Partial<GameSettings>) => void;
  dispatch: (action: RoundAction) => void;
  nextRound: () => boolean;
  endSession: () => void;
  setPref: (patch: Partial<Prefs>) => void;
  clearData: () => Promise<void>;
  /** --- Online multiplayer (host-authoritative room) --- */
  onlineAvailable: boolean;
  onlineStatus: 'idle' | 'connecting' | 'open' | 'closed';
  room: RoomSnapshot | null;
  roomRole: 'host' | 'player' | null;
  mySeatIndex: number | null;
  roomError: string | null;
  /** Host: create a room for the current session/round and show its QR. */
  startOnlineRoom: () => boolean;
  /** Joiner: join a room by code (QR scan or manual entry). */
  joinOnlineRoom: (code: string, name?: string) => Promise<boolean>;
  setRoomReady: (ready: boolean) => void;
  /** Host: leave the lobby and start the synced game. */
  startOnlineGame: () => void;
  leaveOnlineRoom: () => void;
}

const GameContext = createContext<GameApi | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [stats, setStats] = useState<Stats>(EMPTY_STATS);
  const [session, setSession] = useState<Session | null>(null);
  const [round, setRound] = useState<Round | null>(null);
  const [roundError, setRoundError] = useState<string | null>(null);
  const [activeLane, setActiveLaneState] = useState<Lane>('friends');
  const [onlineStatus, setOnlineStatus] = useState<'idle' | 'connecting' | 'open' | 'closed'>('idle');
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [roomRole, setRoomRole] = useState<'host' | 'player' | null>(null);
  const [mySeatIndex, setMySeatIndexState] = useState<number | null>(null);
  const [roomError, setRoomError] = useState<string | null>(null);
  const roundRef = useRef<Round | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const onlineRef = useRef<OnlineClient | null>(null);
  const roomRef = useRef<RoomSnapshot | null>(null);
  const roleRef = useRef<'host' | 'player' | null>(null);
  const versionRef = useRef(0);
  const authResolveRef = useRef<(() => void) | null>(null);
  const finishedCommittedRef = useRef<string | null>(null);

  // Keep the ref in sync after commit so dispatch() always reads the latest round.
  useEffect(() => {
    roundRef.current = round;
  }, [round]);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    roomRef.current = room;
  }, [room]);

  useEffect(() => {
    roleRef.current = roomRole;
  }, [roomRole]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw && !cancelled) {
          const parsed = JSON.parse(raw) as Partial<Persisted>;
          setPrefs({ ...DEFAULT_PREFS, ...parsed.prefs });
          setStats({ ...EMPTY_STATS, ...parsed.stats });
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
        ownPlayerIds: input.players.filter((p) => p.ownPhone).map((p) => p.id),
      });
      return beginRound(nextSession, createRng(seed));
    },
    [beginRound],
  );

  const startInviteGame = useCallback<GameApi['startInviteGame']>(
    (input) => {
      const seed = randomSeed();
      const nextSession = createSession({
        lane: input.lane,
        mode: input.mode,
        players: input.players,
        settings: input.settings,
        seed,
        ownPlayerIds: input.players.filter((p) => p.ownPhone).map((p) => p.id),
      });
      return beginRound(nextSession, createRng(seed));
    },
    [beginRound],
  );

  const joinInvite = useCallback<GameApi['joinInvite']>(
    (payload, mySeatIndex) => {
      const joined = createInviteSession(payload, mySeatIndex);
      return beginRound(joined, createRng(payload.seed));
    },
    [beginRound],
  );

  const setMySeat = useCallback((index: number | null) => {
    setSession((current) => (current ? { ...current, mySeatIndex: index } : current));
  }, []);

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
    setStats((current) => recordRoundPlayed(current, from, Date.now(), next.roundNumber === 1));
  }, []);

  /** Host: publish the true state (monotonic version) to the room. */
  const publishHostState = useCallback((sessionValue: Session, roundValue: Round | null) => {
    const client = onlineRef.current;
    if (!client || roleRef.current !== 'host') return;
    versionRef.current += 1;
    client.send({
      type: 'host.state',
      version: versionRef.current,
      session: sessionValue,
      round: roundValue,
    });
  }, []);

  /**
   * Apply a server state to a JOINER device. The session carries the
   * roster/scores from the host; points commit exactly once per round.
   */
  const applyRemoteState = useCallback((remoteSession: Session, remoteRound: Round | null) => {
    setSession((current) => {
      const merged: Session = {
        ...remoteSession,
        mySeatIndex: current?.id === remoteSession.id ? current.mySeatIndex : remoteSession.mySeatIndex ?? null,
        ownPlayerIds: remoteSession.ownPlayerIds ?? current?.ownPlayerIds ?? [],
      };
      return merged;
    });
    setActiveLaneState(remoteSession.lane);
    const previous = roundRef.current;
    if (remoteRound?.finished && previous && !previous.finished && finishedCommittedRef.current !== remoteRound.id) {
      finishedCommittedRef.current = remoteRound.id;
      setStats((current) => recordRoundPlayed(current, remoteSession, Date.now(), remoteRound.roundNumber === 1));
      setSession((current) =>
        current
          ? {
              ...current,
              players: current.players.map((player) => ({
                ...player,
                score: player.score + (remoteRound.points[player.id] ?? 0),
              })),
            }
          : current,
      );
    }
    setRound(remoteRound);
    setRoundError(null);
  }, []);

  /** Wire the online client once; handles every server message. */
  useEffect(() => {
    const client = createOnlineClient();
    if (!client) return;
    onlineRef.current = client;
    const offStatus = client.onStatus((status) => {
      setOnlineStatus(status);
      // Re-auth on every (re)connect so the server resumes this seat.
      if (status === 'open') {
        void getStoredGuest().then((stored) => {
          if (stored.token) {
            client.send({ type: 'auth.guest', token: stored.token, name: stored.name || undefined });
          }
        });
      }
    });
    const offMessage = client.onMessage((message: ServerMessage) => {
      switch (message.type) {
        case 'welcome': {
          void storeGuest(message.token, undefined);
          authResolveRef.current?.();
          authResolveRef.current = null;
          setRoom(message.room.code ? message.room : null);
          setRoomRole(message.room.code ? message.role : null);
          setMySeatIndexState(message.seatIndex);
          versionRef.current = message.room.version;
          // Only joiners apply the projection; the host owns the true round.
          if (message.session && message.role === 'player') {
            applyRemoteState({ ...message.session, mySeatIndex: message.seatIndex }, message.round);
          }
          break;
        }
        case 'room.snapshot':
          setRoom(message.room);
          versionRef.current = message.room.version;
          break;
        case 'state':
          if (roleRef.current !== 'host') {
            applyRemoteState(message.session, message.round);
          }
          break;
        case 'action.request': {
          // Host side: only the host phone applies remote actions, and
          // only after re-validating against the true local round.
          if (roleRef.current !== 'host') break;
          const hostSession = sessionRef.current;
          const hostRound = roundRef.current;
          if (!hostSession || !hostRound) break;
          const seatIndex =
            roomRef.current?.players.findIndex((entry) => entry.accountId === message.fromAccountId) ?? -1;
          if (seatIndex < 0) break;
          if (!canPlayerAct(hostSession, hostRound, seatIndex, message.action)) break;
          const next = applyRoundAction(hostRound, message.action, hostSession);
          if (next === hostRound) break;
          setRound(next);
          if (next.finished && !hostRound.finished && finishedCommittedRef.current !== next.id) {
            finishedCommittedRef.current = next.id;
            commitRound(next, hostSession);
          }
          publishHostState(hostSession, next);
          break;
        }
        case 'error':
          setRoomError(message.message);
          break;
        case 'pong':
          break;
      }
    });
    client.connect();
    return () => {
      offStatus();
      offMessage();
      client.close();
      onlineRef.current = null;
    };
  }, [applyRemoteState, commitRound, publishHostState]);

  const ensureGuest = useCallback(async (name?: string) => {
    const client = onlineRef.current;
    if (!client) return false;
    const stored = await getStoredGuest();
    const welcomed = new Promise<void>((resolve) => {
      authResolveRef.current = resolve;
      setTimeout(() => {
        if (authResolveRef.current === resolve) authResolveRef.current = null;
        resolve();
      }, 8000);
    });
    client.send({ type: 'auth.guest', token: stored.token ?? undefined, name: name ?? (stored.name || undefined) });
    await welcomed;
    return true;
  }, []);

  const startOnlineRoom = useCallback(() => {
    const client = onlineRef.current;
    const currentSession = sessionRef.current;
    if (!client || !currentSession) return false;
    setRoomError(null);
    void ensureGuest(currentSession.players[0]?.name).then(() => {
      client.send({
        type: 'room.create',
        session: currentSession,
        round: roundRef.current,
      });
    });
    return true;
  }, [ensureGuest]);

  const joinOnlineRoom = useCallback(
    async (code: string, name?: string) => {
      const client = onlineRef.current;
      if (!client) return false;
      setRoomError(null);
      const stored = await getStoredGuest();
      const displayName = (name ?? stored.name) || undefined;
      await ensureGuest(displayName);
      client.send({ type: 'room.join', code, name: displayName });
      if (displayName) await storeGuest(stored.token ?? '', displayName);
      return true;
    },
    [ensureGuest],
  );

  const setRoomReady = useCallback((ready: boolean) => {
    onlineRef.current?.send({ type: 'room.ready', ready });
  }, []);

  const startOnlineGame = useCallback(() => {
    const client = onlineRef.current;
    if (!client) return;
    client.send({ type: 'host.start' });
    versionRef.current = roomRef.current ? versionRef.current + 1 : versionRef.current;
    publishHostState(sessionRef.current as Session, roundRef.current);
  }, [publishHostState]);

  const leaveOnlineRoom = useCallback(() => {
    const client = onlineRef.current;
    if (client) {
      if (roleRef.current === 'host') client.send({ type: 'host.end' });
      client.send({ type: 'room.leave' });
    }
    setRoom(null);
    setRoomRole(null);
    setMySeatIndexState(null);
    setRoomError(null);
  }, []);

  const dispatch = useCallback<GameApi['dispatch']>(
    (action) => {
      const current = roundRef.current;
      const currentSession = sessionRef.current;
      if (!current || !currentSession) return;
      // Online joiner: never mutate locally — send intent to the host.
      if (roleRef.current === 'player' && roomRef.current) {
        onlineRef.current?.send({ type: 'action', action, baseVersion: versionRef.current });
        return;
      }
      // Online host: local play stays authoritative and is published.
      if (roleRef.current === 'host' && roomRef.current) {
        const next = applyRoundAction(current, action, currentSession);
        if (next === current) return;
        setRound(next);
        if (next.finished && !current.finished) {
          commitRound(next, currentSession);
        }
        publishHostState(currentSession, next);
        return;
      }
      const next = applyRoundAction(current, action, currentSession);
      if (next === current) return;
      setRound(next);
      if (next.finished && !current.finished) {
        commitRound(next, currentSession);
      }
    },
    [commitRound, publishHostState],
  );

  const nextRound = useCallback(() => {
    if (!session) return false;
    // Online joiner: the host deals the next round and publishes it.
    if (roleRef.current === 'player' && roomRef.current) return false;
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
    if (roleRef.current === 'host' && roomRef.current) {
      publishHostState(withUsed, created);
    }
    return true;
  }, [session, beginRound, publishHostState]);

  const endSession = useCallback(() => {
    if (onlineRef.current && roleRef.current === 'host') {
      onlineRef.current.send({ type: 'host.end' });
    }
    if (onlineRef.current) onlineRef.current.send({ type: 'room.leave' });
    setRoom(null);
    setRoomRole(null);
    setMySeatIndexState(null);
    setSession(null);
    setRound(null);
    setRoundError(null);
  }, []);

  const clearData = useCallback(async () => {
    setPrefs(DEFAULT_PREFS);
    setStats(EMPTY_STATS);
    setSession(null);
    setRound(null);
    setRoom(null);
    setRoomRole(null);
    setMySeatIndexState(null);
    setRoomError(null);
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
      await AsyncStorage.removeItem('oddly:guestToken');
      await AsyncStorage.removeItem('oddly:guestName');
    } catch {
      // Ignore unavailable storage.
    }
  }, []);

  const api = useMemo<GameApi>(
    () => ({
      hydrated,
      prefs,
      stats,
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
      startInviteGame,
      joinInvite,
      setMySeat,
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
      onlineAvailable: multiplayerUrl() !== null,
      onlineStatus,
      room,
      roomRole,
      mySeatIndex,
      roomError,
      startOnlineRoom,
      joinOnlineRoom,
      setRoomReady,
      startOnlineGame,
      leaveOnlineRoom,
    }),
    [
      hydrated,
      prefs,
      stats,
      session,
      round,
      roundError,
      activeLane,
      t,
      startGame,
      startChallenge,
      startInviteGame,
      joinInvite,
      setMySeat,
      dispatch,
      nextRound,
      endSession,
      clearData,
      onlineStatus,
      room,
      roomRole,
      mySeatIndex,
      roomError,
      startOnlineRoom,
      joinOnlineRoom,
      setRoomReady,
      startOnlineGame,
      leaveOnlineRoom,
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
