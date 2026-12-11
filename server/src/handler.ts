import { createServer } from 'node:http';

import { WebSocketServer, WebSocket, type WebSocket as WebSocketInstance } from 'ws';

import { createStore, newAccountId, newToken, type Store } from './db.js';
import { RoomError, RoomManager, type LiveClient } from './rooms.js';
import type { ClientMessage, ServerMessage } from '../../src/game/protocol.js';

/**
 * Shared Oddly multiplayer handler.
 *
 * - Offline/local: `index.ts` listens on PORT and serves this.
 * - Vercel: `api/ws.ts` at the project root exports the HTTP server so
 *   Vercel Functions can hold the WebSocket connections (Fluid compute).
 *
 * Guest accounts: `auth.guest` mints (or resumes) an account token.
 * Rooms: host creates (with its session roster), joiners claim seats,
 * ready-up in the lobby, host starts. The host phone is authoritative
 * (it runs the engine and publishes Session/Round); the server stores
 * the true state (Neon when DATABASE_URL is set) and forwards a
 * per-player projection so secrets never leak.
 */

interface ClientState {
  accountId: string | null;
  live: LiveClient;
}

function send(ws: WebSocketInstance, message: ServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message));
}

function sendError(ws: WebSocketInstance, error: unknown): void {
  if (error instanceof RoomError) {
    send(ws, { type: 'error', code: error.code, message: error.message });
  } else {
    send(ws, { type: 'error', code: 'server.error', message: 'Something went wrong.' });
  }
}

function requireAccount(state: ClientState): string {
  if (!state.accountId) throw new RoomError('auth.required', 'Sign in as a guest first.');
  return state.accountId;
}

export async function createOddlyServer(databaseUrl?: string) {
  const store: Store = createStore(databaseUrl);
  let initError: unknown = null;
  try {
    await store.init();
  } catch (error) {
    // A failed database init falls back to memory for this process.
    initError = error;
    console.error('[oddly-server] database init failed, falling back to memory:', error);
  }
  const persistent = store.persistent && Boolean(databaseUrl) && !initError;
  const rooms = new RoomManager(store);

  // Token per socket: kept server-side so a client never needs to echo
  // its credential on every message (the welcome carries it once).
  const stateToken = new Map<WebSocketInstance, string>();

  const http = createServer((req, res) => {
    if (req.url === '/health' || req.url === '/api/health') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: true, persistent }));
      return;
    }
    res.writeHead(404, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: 'not found' }));
  });

  const wss = new WebSocketServer({ server: http });

  wss.on('connection', (ws) => {
    const state: ClientState = {
      accountId: null,
      live: {
        accountId: '',
        send: (message: unknown) => {
          if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message));
        },
      },
    };

    ws.on('message', async (raw) => {
      let message: ClientMessage;
      try {
        message = JSON.parse(String(raw)) as ClientMessage;
      } catch {
        send(ws, { type: 'error', code: 'bad.message', message: 'Unreadable message.' });
        return;
      }

      try {
        switch (message.type) {
          case 'ping':
            send(ws, { type: 'pong' });
            return;

          case 'auth.guest': {
            let account = message.token ? await store.accountByToken(message.token) : null;
            if (!account) {
              account = {
                id: newAccountId(),
                token: newToken(),
                name: (message.name ?? '').trim() || 'Guest',
              };
              await store.upsertAccount(account);
            } else if (message.name?.trim()) {
              account = { ...account, name: message.name.trim() };
              await store.upsertAccount(account);
            }
            state.accountId = account.id;
            state.live.accountId = account.id;
            stateToken.set(ws, account.token);
            const room = await rooms.resume(account.id);
            if (room) await rooms.attach(room.code, account.id, state.live);
            const projected = room ? rooms.projectedFor(room, account.id) : null;
            send(ws, {
              type: 'welcome',
              accountId: account.id,
              token: account.token,
              role: room && room.hostAccountId === account.id ? 'host' : 'player',
              seatIndex: room ? rooms.seatIndexOf(room, account.id) : null,
              room: room
                ? rooms.snapshot(room)
                : { code: '', status: 'lobby', mode: 'odd-one-out', players: [], version: 0, createdAt: 0 },
              session: projected?.session ?? null,
              round: projected?.round ?? null,
            });
            return;
          }

          case 'room.create': {
            const accountId = requireAccount(state);
            const account = await store.accountByToken(stateToken.get(ws) ?? '');
            const room = await rooms.createRoom(
              accountId,
              account?.name ?? 'Host',
              message.session,
              message.round ? { session: message.session, round: message.round } : { session: message.session, round: null },
            );
            await rooms.attach(room.code, accountId, state.live);
            const seatIndex = rooms.seatIndexOf(room, accountId);
            const projected = rooms.projectedFor(room, accountId);
            send(ws, {
              type: 'welcome',
              accountId,
              token: account?.token ?? '',
              role: 'host',
              seatIndex,
              room: rooms.snapshot(room),
              session: projected?.session ?? null,
              round: projected?.round ?? null,
            });
            return;
          }

          case 'room.join': {
            const accountId = requireAccount(state);
            const account = await store.accountByToken(stateToken.get(ws) ?? '');
            const { room, seatIndex } = await rooms.joinRoom(
              message.code,
              accountId,
              message.name ?? account?.name ?? 'Guest',
              message.seatIndex,
            );
            await rooms.attach(room.code, accountId, state.live);
            const projected = rooms.projectedFor(room, accountId);
            send(ws, {
              type: 'welcome',
              accountId,
              token: account?.token ?? '',
              role: room.hostAccountId === accountId ? 'host' : 'player',
              seatIndex,
              room: rooms.snapshot(room),
              session: projected?.session ?? null,
              round: projected?.round ?? null,
            });
            return;
          }

          case 'room.ready':
            requireAccount(state);
            rooms.setReady(state.accountId!, message.ready);
            return;

          case 'host.start':
            requireAccount(state);
            rooms.start(state.accountId!);
            return;

          case 'host.state':
            requireAccount(state);
            rooms.publishState(state.accountId!, message.version, {
              session: message.session,
              round: message.round,
            });
            return;

          case 'host.end':
            requireAccount(state);
            rooms.end(state.accountId!);
            return;

          case 'action':
            requireAccount(state);
            rooms.forwardAction(state.accountId!, message.action, message.baseVersion);
            return;

          case 'room.leave':
            if (state.accountId) rooms.leave(state.accountId, state.live);
            return;

          default:
            send(ws, { type: 'error', code: 'bad.message', message: 'Unknown message type.' });
        }
      } catch (error) {
        sendError(ws, error);
      }
    });

    ws.on('close', () => {
      stateToken.delete(ws);
      if (state.accountId) rooms.detach(state.accountId, state.live);
    });
  });

  return { http, wss, store, rooms, persistent };
}
