import type { Round, RoundAction, Session } from './types';

export type { Round, RoundAction, Session };

/**
 * Online multiplayer protocol (host-authoritative).
 *
 * The host phone runs the existing local engine and owns the TRUE
 * Session + Round. Clients send intent actions; the host validates them
 * against its local game and publishes the resulting Session/Round.
 * The server stores the true state in Neon and relays a per-player
 * *projection*: a deep copy of the round with other players' secrets
 * blanked out, so no phone ever receives the secret word, the other
 * prompt, the impostor list, or another player's private pick/answer
 * before the reveal stage.
 *
 * This module depends only on types — it runs identically in the Expo
 * app and in the Node server (`server/`), and is covered by
 * `protocol.test.ts`.
 */

export type ClientRole = 'host' | 'player';

export interface RoomPlayer {
  /** Seat player id (p1, p2, …) as used by the local engine. */
  playerId: string;
  name: string;
  avatar: number;
  /** Account id bound to this seat (host seat is bound at create). */
  accountId?: string;
  /** Online right now (has a live socket in the room). */
  online: boolean;
  /** Joiner confirmed ready in the lobby. */
  ready: boolean;
  host?: boolean;
}

export type RoomStatus = 'lobby' | 'playing' | 'ended';

export interface RoomSnapshot {
  code: string;
  status: RoomStatus;
  mode: Session['mode'];
  players: RoomPlayer[];
  /** Monotonic version, bumped on every accepted state publish. */
  version: number;
  createdAt: number;
}

export interface WelcomeMessage {
  type: 'welcome';
  accountId: string;
  token: string;
  role: ClientRole;
  seatIndex: number | null;
  room: RoomSnapshot;
  /** This device's projection of the current state (players: none yet). */
  session: Session | null;
  round: Round | null;
}

/** Client → server. */
export type ClientMessage =
  | { type: 'auth.guest'; name?: string; token?: string }
  | { type: 'room.create'; session: Session; round: Round | null }
  | { type: 'room.join'; code: string; name?: string; seatIndex?: number | null }
  | { type: 'room.leave' }
  | { type: 'room.ready'; ready: boolean }
  | { type: 'host.start' }
  | { type: 'host.state'; version: number; session: Session; round: Round | null }
  | { type: 'host.end' }
  | { type: 'action'; action: RoundAction; baseVersion: number }
  | { type: 'ping' };

/** Server → client. */
export type ServerMessage =
  | WelcomeMessage
  | { type: 'room.snapshot'; room: RoomSnapshot }
  | { type: 'state'; version: number; session: Session; round: Round | null }
  | { type: 'action.request'; fromAccountId: string; action: RoundAction; baseVersion: number }
  | { type: 'error'; code: string; message: string }
  | { type: 'pong' };

export interface PublishedState {
  session: Session;
  round: Round | null;
}

const SECRET_PLACEHOLDER = '…';

/**
 * Which player (if any) owns the secret currently being revealed.
 * Mirrors `currentTurnPlayer` in rounds.ts without importing the
 * engine (the server must not depend on content packs).
 */
function secretOwnerId(session: Session, round: Round): string | null {
  switch (round.mode) {
    case 'odd-one-out':
    case 'same-question':
      return session.players[Math.min(round.revealIndex, session.players.length - 1)]?.id ?? null;
    case 'who-said-sorry-first':
      return round.stage === 'pick'
        ? session.players[Math.min(round.pickerIndex, session.players.length - 1)]?.id ?? null
        : null;
    case 'know-me': {
      const km = round as Extract<Round, { mode: 'know-me' }>;
      if (round.stage === 'answer') return km.actorId;
      if (round.stage === 'guess') {
        return session.players.find((player) => player.id !== km.actorId)?.id ?? null;
      }
      return null;
    }
    default:
      return null;
  }
}

/**
 * Project the true round to what ONE player may see at this seat.
 *
 * - Odd One Out secret stage: crew see the real word, impostors see the
 *   decoy (or project value null → category only when blind), everyone
 *   else sees nothing. `impostorIds` is hidden until guess/result so a
 *   cheater cannot read who the impostors are from the payload.
 * - Plaintext secret fields (`word`, `decoyWord`, `samePrompt`,
 *   `oddPrompt`) are replaced with a placeholder for everyone; the
 *   owning player gets their own value written into `word` /
 *   `samePrompt` respectively, which is exactly what the existing
 *   screens read (`round.word` for crew/decoy for impostors,
 *   `round.oddPrompt`/`samePrompt` by `oddPlayerId` — still needed:
 *   the odd player must know they are odd. We keep `oddPlayerId` but a
 *   non-odd player never sees the odd prompt.)
 * - Who Said Sorry: picks stay hidden from non-pickers until result.
 * - Know Me: answerIndex hidden from the guesser until result.
 * - At/after reveal stages (guess/result) everything is public again,
 *   except `guessOptions` which would hand the answer to the guesser
 *   before they commit — the guesser still needs the options! The
 *   options themselves are not secret (tap-to-pick candidates), so they
 *   stay; `word` stays hidden until the guess is locked in (result).
 *
 * `seatIndex === null` is a watcher: no secrets at all.
 * The host keeps the TRUE round locally and never uses a projection.
 */
export function projectRound(session: Session, round: Round, seatIndex: number | null): Round {
  const next = structuredClone(round) as Round;
  const myId = seatIndex !== null ? session.players[seatIndex]?.id ?? null : null;
  const ownerId = secretOwnerId(session, round);
  const isOwner = myId !== null && myId === ownerId;
  const revealed = round.stage === 'result';

  switch (next.mode) {
    case 'odd-one-out': {
      const r = next as Extract<Round, { mode: 'odd-one-out' }>;
      const trueRound = round as Extract<Round, { mode: 'odd-one-out' }>;
      if (!revealed) r.impostorIds = [];
      if (round.stage === 'secret' && isOwner && myId) {
        const amImpostor = trueRound.impostorIds.includes(myId);
        r.word = amImpostor
          ? session.settings.blindImpostor
            ? SECRET_PLACEHOLDER
            : trueRound.decoyWord
          : trueRound.word;
        // Screens key the "impostor" styling off impostorIds membership;
        // the owner may know their own role, but never the others.
        r.impostorIds = amImpostor ? [myId] : [];
      } else if (!revealed) {
        // Includes the guess stage: guessOptions are public candidates,
        // but the real word stays hidden until the guess is locked in.
        r.word = SECRET_PLACEHOLDER;
      }
      r.decoyWord = SECRET_PLACEHOLDER;
      if (round.stage !== 'result') r.guess = null;
      return r;
    }
    case 'same-question': {
      const r = next as Extract<Round, { mode: 'same-question' }>;
      const trueRound = round as Extract<Round, { mode: 'same-question' }>;
      if (round.stage === 'secret' && isOwner && myId) {
        const mine = myId === trueRound.oddPlayerId ? trueRound.oddPrompt : trueRound.samePrompt;
        r.samePrompt = mine;
        r.oddPrompt = SECRET_PLACEHOLDER;
      } else if (!revealed) {
        r.samePrompt = SECRET_PLACEHOLDER;
        r.oddPrompt = SECRET_PLACEHOLDER;
      }
      if (!revealed) r.oddPlayerId = '';
      return r;
    }
    case 'who-said-sorry-first': {
      const r = next as Extract<Round, { mode: 'who-said-sorry-first' }>;
      if (round.stage !== 'result') {
        const picks: Record<string, string> = {};
        for (const [pickerId, pick] of Object.entries(r.picks)) {
          picks[pickerId] = pickerId === myId ? pick : SECRET_PLACEHOLDER;
        }
        r.picks = picks;
      }
      return r;
    }
    case 'know-me': {
      const r = next as Extract<Round, { mode: 'know-me' }>;
      const trueRound = round as Extract<Round, { mode: 'know-me' }>;
      const amGuesser = myId !== null && myId !== trueRound.actorId;
      if (round.stage === 'guess' && amGuesser) r.answerIndex = null;
      if (round.stage === 'answer' && !isOwner) r.answerIndex = null;
      return r;
    }
    default:
      return next;
  }
}

/** Project a published state to one seat (session passes through). */
export function projectState(state: PublishedState, seatIndex: number | null): PublishedState {
  return {
    session: state.session,
    round: state.round ? projectRound(state.session, state.round, seatIndex) : null,
  };
}

/** True when this seat may act on `action` in the current round. */
export function canPlayerAct(session: Session, round: Round, seatIndex: number, action: RoundAction): boolean {
  const player = session.players[seatIndex];
  if (!player) return false;
  const ownerId = secretOwnerId(session, round);
  switch (action.type) {
    case 'reveal':
    case 'hide':
      return round.stage === 'secret' && ownerId === player.id;
    case 'next':
      // Handoff "I'm ready" belongs to the featured player; deeper/dare
      // next is host-driven only. Clues/discuss advance is the host's.
      if (round.mode === 'odd-one-out' || round.mode === 'same-question') {
        return round.stage === 'handoff' && ownerId === player.id;
      }
      return false;
    case 'pick':
      return (
        round.mode === 'who-said-sorry-first' &&
        round.stage === 'pick' &&
        session.players[Math.min(round.pickerIndex, session.players.length - 1)]?.id === player.id &&
        action.playerId !== player.id
      );
    case 'pick-option': {
      if (round.mode !== 'know-me' || round.stage === 'result') return false;
      const km = round as Extract<Round, { mode: 'know-me' }>;
      const actor = session.players.findIndex((entry) => entry.id === km.actorId);
      const partner = session.players.findIndex((entry) => entry.id !== km.actorId);
      return round.stage === 'answer' ? actor === seatIndex : partner === seatIndex;
    }
    case 'guess':
      return round.mode === 'odd-one-out' && round.stage === 'guess' && round.guesserId === player.id;
    case 'set-clue':
      return action.playerId === player.id;
    case 'skip-secret': {
      // Online secret pass: the engine cursor only moves forward. A
      // joiner may skip to their own seat or to the clues/discuss stage;
      // skipping backwards or past the finish is refused here and in
      // the engine (`skipSecretTo` clamps the same way). Asking for the
      // next seat (no target) is legal from the current turn only if
      // the caller is not already past it — the engine treats
      // target <= cursor as a no-op stay, which is harmless.
      if (round.mode !== 'odd-one-out' && round.mode !== 'same-question') return false;
      if (round.stage !== 'secret' && round.stage !== 'handoff') return false;
      const target = action.toIndex ?? round.revealIndex + 1;
      if (target <= round.revealIndex) return false;
      if (target < session.players.length) return target === seatIndex;
      // toIndex >= player count (or omitted at the last seat) means
      // "done seeing secrets" — any seat may signal completion, but the
      // host screen is local so an online player doing this just ends
      // the secret pass for everyone, which matches the in-room flow
      // where each phone sees its secret in turn.
      return true;
    }
    case 'accuse':
    case 'submit-vote':
      // Group votes are cast together on the host phone; online players
      // do not vote remotely in v1 (keeps the accusation UI identical).
      return false;
    default:
      return false;
  }
}

/** Six-character unambiguous room code (no 0/O/1/I/L). */
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function makeRoomCode(random: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)] || 'A';
  }
  return code;
}

export function normalizeRoomCode(raw: string): string {
  return raw.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 6);
}

/** Invite deep link for the online room QR: oddly://room?code=XXXXXX */
export function roomUrl(code: string): string {
  return `oddly://room?code=${encodeURIComponent(code)}`;
}

export function parseRoomInput(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const codeMatch = trimmed.match(/code=([A-Za-z0-9]+)/i);
  // Bare codes only (optional whitespace separators) — prose is rejected.
  const candidate = codeMatch
    ? codeMatch[1]
    : /^[A-Za-z0-9\s-]+$/.test(trimmed)
      ? trimmed.replace(/[^A-Za-z0-9]/g, '')
      : '';
  const code = normalizeRoomCode(candidate);
  return code.length === 6 ? code : null;
}
