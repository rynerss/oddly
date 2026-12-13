import { getPack, packsForMode } from '@/content';
import { MODE_MAP } from './modes';
import { createSession, makePlayers } from './session';
import type { Lane, ModeId, Session } from './types';
import { clamp } from './random';

export interface ChallengePayload {
  version: 1;
  mode: ModeId;
  packId: string;
  seed: number;
  players: number;
}

const MAX_SEED = 2 ** 31 - 1;

/** The live web build. Override with EXPO_PUBLIC_SITE_URL for a custom domain. */
export const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL ?? 'https://oddly-livid.vercel.app').replace(/\/$/, '');

/** Short, human-readable code used on share cards and in chat. */
export function displayCode(seed: number): string {
  return (seed % 36 ** 5).toString(36).toUpperCase().padStart(5, '0');
}

export function codeToSeed(code: string): number | null {
  if (!/^[0-9A-Z]{3,8}$/i.test(code)) return null;
  const seed = parseInt(code, 36);
  return Number.isFinite(seed) && seed >= 0 ? seed % MAX_SEED : null;
}

export function encodeChallenge(payload: ChallengePayload): string {
  return [
    `v=${payload.version}`,
    `m=${encodeURIComponent(payload.mode)}`,
    `p=${encodeURIComponent(payload.packId)}`,
    `s=${payload.seed}`,
    `n=${payload.players}`,
  ].join('&');
}

export function challengeUrl(payload: ChallengePayload): string {
  return `oddly://challenge?${encodeChallenge(payload)}`;
}

/**
 * Web link shown on the share card. It opens the live app at `/challenge`,
 * which reads the same params and deals the same round on the friend's phone.
 */
export function shareLink(payload: ChallengePayload): string {
  return `${SITE_URL}/challenge?${encodeChallenge(payload)}`;
}

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function decodeChallenge(params: RawParams): ChallengePayload | null {
  const mode = first(params.m) as ModeId | undefined;
  if (!mode || !MODE_MAP[mode] || !MODE_MAP[mode].available) return null;

  const packId = first(params.p);
  if (!packId) return null;
  const pack = getPack(packId);
  if (!pack || pack.mode !== mode) return null;
  if (!packsForMode(mode).some((entry) => entry.id === pack.id)) return null;

  const seed = Number(first(params.s));
  if (!Number.isInteger(seed) || seed < 0 || seed > MAX_SEED) return null;

  const players = clamp(Number(first(params.n) ?? 4) || 4, 2, 20);
  return { version: 1, mode, packId, seed, players };
}

export function laneForMode(mode: ModeId): Lane {
  return mode === 'who-said-sorry-first' || mode === 'know-me' || mode === 'deeper' || mode === 'dare-dice' || mode === 'odd-one-out-two'
    ? 'couples'
    : mode === 'team-clash'
      ? 'gatherings'
      : 'friends';
}

/**
 * A challenge opens straight into a pre-dealt round. Players are named by the
 * app and can be renamed in one tap, so the link needs no setup.
 */
export function createChallengeSession(payload: ChallengePayload, names?: string[]): Session {
  const lane = laneForMode(payload.mode);
  return createSession({
    lane,
    mode: payload.mode,
    players: makePlayers(payload.players, names),
    settings: { packId: payload.packId },
    id: `challenge-${displayCode(payload.seed).toLowerCase()}`,
    createdAt: payload.seed,
  });
}
