import { defaultPackFor } from '@/content';
import type { Heat } from '@/content/types';

import { MODE_MAP, laneMeta } from './modes';
import type { GameSettings, Lane, ModeId, Player, Session } from './types';
import { clamp } from './random';

export const AVATAR_COUNT = 12;

const GUEST_NAMES = [
  'Sam',
  'Alex',
  'Noor',
  'Ravi',
  'June',
  'Milo',
  'Ada',
  'Theo',
  'Iris',
  'Kai',
  'Zara',
  'Leo',
  'Nia',
  'Otis',
  'Maya',
  'Pia',
  'Hugo',
  'Sol',
  'Ben',
  'Cleo',
];

export function makePlayer(index: number, name?: string, ownPhone = false): Player {
  return {
    id: `p${index + 1}`,
    name: name?.trim() || GUEST_NAMES[index % GUEST_NAMES.length],
    avatar: index % AVATAR_COUNT,
    score: 0,
    ownPhone,
  };
}

export function makePlayers(count: number, names: string[] = []): Player[] {
  return Array.from({ length: count }, (_, index) => makePlayer(index, names[index]));
}

/** Builds a roster from full player specs (invite games). */
export function makePlayersFromSpecs(specs: { name: string; avatar: number; ownPhone?: boolean }[]): Player[] {
  return specs.map((spec, index) => ({
    id: `p${index + 1}`,
    name: spec.name.trim() || makePlayer(index).name,
    avatar: ((spec.avatar % AVATAR_COUNT) + AVATAR_COUNT) % AVATAR_COUNT,
    score: 0,
    ownPhone: Boolean(spec.ownPhone),
  }));
}

/** Expands or trims a roster while keeping the players already entered. */
export function resizeRoster(players: Player[], count: number): Player[] {
  const next = players.slice(0, count).map((player, index) => ({ ...player, id: `p${index + 1}` }));
  while (next.length < count) {
    next.push(makePlayer(next.length));
  }
  return next;
}

export function defaultSettings(lane: Lane, mode: ModeId, packId?: string, heat: Heat = 'sweet'): GameSettings {
  const familyFriendly = laneMeta(lane).forcedFamilyFriendly;
  const fallbackPack = defaultPackFor(mode, { familyFriendly, heat }, lane);
  return {
    packId: packId ?? fallbackPack?.id ?? '',
    impostors: 1,
    blindImpostor: false,
    timerSeconds: lane === 'couples' ? 0 : 90,
    familyFriendly,
    heat,
    quickDeal: lane === 'gatherings',
    skipTokens: 3,
  };
}

let sessionCounter = 0;

export function createSession(input: {
  lane: Lane;
  mode: ModeId;
  players: Player[];
  settings?: Partial<GameSettings>;
  id?: string;
  roundNumber?: number;
  usedItemIds?: string[];
  createdAt?: number;
  ownPlayerIds?: string[];
  mySeatIndex?: number | null;
  seed?: number;
}): Session {
  const base = defaultSettings(input.lane, input.mode, input.settings?.packId, input.settings?.heat);
  sessionCounter += 1;
  return {
    id: input.id ?? `s${Date.now().toString(36)}${sessionCounter}`,
    lane: input.lane,
    mode: input.mode,
    players: input.players.map((player, index) => ({
      ...player,
      id: `p${index + 1}`,
      score: player.score ?? 0,
    })),
    settings: { ...base, ...input.settings },
    roundNumber: input.roundNumber ?? 0,
    usedItemIds: input.usedItemIds ?? [],
    createdAt: input.createdAt ?? Date.now(),
    ownPlayerIds: input.ownPlayerIds ?? [],
    mySeatIndex: input.mySeatIndex ?? null,
    seed: input.seed,
  };
}

export function clampImpostors(count: number, playerCount: number): number {
  return clamp(count, 1, Math.min(3, Math.max(1, playerCount - 2)));
}

export function nextRoundNumber(session: Session): number {
  return session.roundNumber + 1;
}

export interface Stats {
  gameNights: number;
  streak: number;
  roundsPlayed: number;
  /** ISO date (YYYY-MM-DD) of the last finished round. */
  lastPlayedDate: string | null;
}

export const EMPTY_STATS: Stats = { gameNights: 0, streak: 0, roundsPlayed: 0, lastPlayedDate: null };

export function dateKey(timestamp: number): string {
  const date = new Date(timestamp);
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function daysBetween(a: string, b: string): number {
  const first = new Date(`${a}T00:00:00`).getTime();
  const second = new Date(`${b}T00:00:00`).getTime();
  return Math.round((second - first) / 86_400_000);
}

/**
 * A "game night" is one session. Rounds in the same session bump the round
 * counter; finishing the first round of a new day bumps the streak.
 */
export function recordRoundPlayed(
  stats: Stats,
  session: Session,
  now: number,
  isFirstRoundOfSession: boolean,
): Stats {
  const today = dateKey(now);
  const last = stats.lastPlayedDate;
  let streak = stats.streak;
  if (!last) {
    streak = 1;
  } else {
    const gap = daysBetween(last, today);
    if (gap === 0) streak = Math.max(1, streak);
    else if (gap === 1) streak = streak + 1;
    else streak = 1;
  }
  return {
    gameNights: stats.gameNights + (isFirstRoundOfSession ? 1 : 0),
    streak,
    roundsPlayed: stats.roundsPlayed + 1,
    lastPlayedDate: today,
  };
}

export function sessionLaneLabelKey(lane: Lane): string {
  return `lane.${lane}.title`;
}

export function isModeAvailable(mode: ModeId): boolean {
  return MODE_MAP[mode]?.available ?? false;
}
