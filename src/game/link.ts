import { getPack, packsForMode } from '@/content';
import type { Heat } from '@/content/types';
import { MODE_MAP, laneMeta } from './modes';
import { createSession, makePlayer, makePlayers, makePlayersFromSpecs } from './session';
import type { GameSettings, Lane, ModeId, Player, Session } from './types';
import { clamp } from './random';

export interface ChallengePayload {
  version: 1;
  mode: ModeId;
  packId: string;
  seed: number;
  players: number;
}

const MAX_SEED = 2 ** 31 - 1;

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

/** Hosted short link shown on the share card. The app maps it to the same route. */
export function shareLink(payload: ChallengePayload): string {
  return `https://oddly.game/c/${displayCode(payload.seed)}?${encodeChallenge(payload)}`;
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
 * Own-phone invite: scan (QR) or paste this and every phone deals the exact
 * same first round offline from the seed — no server, no accounts.
 * Carries mode, pack, seed, the full roster (names/avatars/own-phone seats)
 * and round settings. Version 2 of the link format.
 */
export interface InvitePlayerSpec {
  name: string;
  avatar: number;
  ownPhone: boolean;
}

export interface InvitePayload {
  version: 2;
  mode: ModeId;
  packId: string;
  seed: number;
  players: InvitePlayerSpec[];
  settings: Partial<GameSettings>;
}

const HEATS: Heat[] = ['sweet', 'spicy', 'deep'];

function encodeSettings(settings: Partial<GameSettings>): string {
  const bit = (value: unknown, fallback: string) => (value === undefined ? fallback : value ? '1' : '0');
  return [
    settings.impostors ?? 1,
    bit(settings.blindImpostor, '0'),
    settings.timerSeconds ?? 90,
    bit(settings.familyFriendly, '0'),
    settings.heat ?? 'sweet',
    bit(settings.quickDeal, '0'),
    settings.skipTokens ?? 3,
  ].join('-');
}

function decodeSettings(raw: string | undefined, lane: Lane): Partial<GameSettings> {
  const parts = (raw ?? '').split('-');
  const heat = HEATS.includes(parts[4] as Heat) ? (parts[4] as Heat) : 'sweet';
  return {
    impostors: clamp(Number(parts[0]) || 1, 1, 3),
    blindImpostor: parts[1] === '1',
    timerSeconds: clamp(Number(parts[2]) || 0, 0, 300),
    familyFriendly: laneMeta(lane).forcedFamilyFriendly ? true : parts[3] === '1',
    heat,
    quickDeal: parts[5] === '1',
    skipTokens: clamp(Number(parts[6]) || 3, 0, 10),
  };
}

function encodePlayers(players: InvitePlayerSpec[]): string {
  return players
    .map((player) => `${encodeURIComponent(player.name.slice(0, 16))}.${player.avatar}.${player.ownPhone ? 1 : 0}`)
    .join(',');
}

function decodePlayers(raw: string | undefined, count: number): InvitePlayerSpec[] {
  const specs: InvitePlayerSpec[] = [];
  for (const chunk of (raw ?? '').split(',')) {
    if (!chunk) continue;
    const [namePart, avatarPart, ownPart] = chunk.split('.');
    let name = '';
    try {
      name = decodeURIComponent(namePart ?? '');
    } catch {
      name = namePart ?? '';
    }
    specs.push({
      name: name.slice(0, 16),
      avatar: clamp(Number(avatarPart) || 0, 0, 11),
      ownPhone: ownPart === '1',
    });
  }
  while (specs.length < count) specs.push({ name: makePlayer(specs.length).name, avatar: specs.length % 12, ownPhone: false });
  return specs.slice(0, 20);
}

export function encodeInvite(payload: InvitePayload): string {
  return [
    `v=${payload.version}`,
    `m=${encodeURIComponent(payload.mode)}`,
    `p=${encodeURIComponent(payload.packId)}`,
    `s=${payload.seed}`,
    `pl=${encodePlayers(payload.players)}`,
    `st=${encodeSettings(payload.settings)}`,
  ].join('&');
}

export function inviteUrl(payload: InvitePayload): string {
  return `oddly://invite?${encodeInvite(payload)}`;
}

/** Hosted link shown under the QR for chat apps; the app maps it to /invite. */
export function inviteShareLink(payload: InvitePayload): string {
  return `https://oddly.game/invite?${encodeInvite(payload)}`;
}

export function decodeInvite(params: RawParams): InvitePayload | null {
  const mode = first(params.m) as ModeId | undefined;
  if (!mode || !MODE_MAP[mode] || !MODE_MAP[mode].available) return null;
  const packId = first(params.p);
  if (!packId) return null;
  const pack = getPack(packId);
  if (!pack || pack.mode !== mode) return null;
  if (!packsForMode(mode).some((entry) => entry.id === pack.id)) return null;
  const seed = Number(first(params.s));
  if (!Number.isInteger(seed) || seed < 0 || seed > MAX_SEED) return null;
  const lane = laneForMode(mode);
  const meta = laneMeta(lane);
  const rawCount = Number(first(params.n) ?? '') || 0;
  const players = decodePlayers(first(params.pl), rawCount > 0 ? clamp(rawCount, meta.minPlayers, 20) : 4);
  if (players.length < meta.minPlayers && players.length < 2) return null;
  return { version: 2, mode, packId, seed, players, settings: decodeSettings(first(params.st), lane) };
}

/** Parse anything a joiner might paste/scan: full URL, query string, or raw params. */
export function parseInviteInput(text: string): InvitePayload | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const query = trimmed.includes('?') ? trimmed.slice(trimmed.indexOf('?') + 1) : trimmed;
  const params: RawParams = {};
  for (const pair of query.split('&')) {
    const eq = pair.indexOf('=');
    if (eq <= 0) continue;
    const key = pair.slice(0, eq);
    const value = pair.slice(eq + 1);
    try {
      params[key] = decodeURIComponent(value);
    } catch {
      params[key] = value;
    }
  }
  return decodeInvite(params);
}

/** Build the invite a host shares from their current setup session. */
export function buildInvitePayload(session: Session, seed: number): InvitePayload {
  return {
    version: 2,
    mode: session.mode,
    packId: session.settings.packId,
    seed,
    players: session.players.map((player) => ({
      name: player.name,
      avatar: player.avatar,
      ownPhone: Boolean(player.ownPhone),
    })),
    settings: { ...session.settings },
  };
}

export function inviteSessionPlayers(payload: InvitePayload): Player[] {
  return makePlayersFromSpecs(payload.players);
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

/** Joiner side: rebuild the host's session locally from the invite. */
export function createInviteSession(payload: InvitePayload, mySeatIndex: number | null): Session {
  const lane = laneForMode(payload.mode);
  const own = payload.players.map((player, index) => (player.ownPhone ? `p${index + 1}` : null)).filter(Boolean) as string[];
  return createSession({
    lane,
    mode: payload.mode,
    players: inviteSessionPlayers(payload),
    settings: { packId: payload.packId, ...payload.settings },
    id: `invite-${displayCode(payload.seed).toLowerCase()}`,
    createdAt: payload.seed,
    ownPlayerIds: own,
    mySeatIndex,
    seed: payload.seed,
  });
}

/** The player id this device is playing as, or null for the host/pass-the-phone. */
export function myPlayerId(session: Session | null): string | null {
  if (!session || session.mySeatIndex === null || session.mySeatIndex === undefined) return null;
  return session.players[session.mySeatIndex]?.id ?? null;
}