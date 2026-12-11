import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ClientMessage, ServerMessage } from '@/game/protocol';

/**
 * App-side client for the Oddly multiplayer server (`server/`).
 *
 * Guest account token persists in AsyncStorage so a reconnect resumes
 * the same account (and seat) after the app is backgrounded/killed.
 * The server URL comes from EXPO_PUBLIC_MULTIPLAYER_URL; without it,
 * online play is unavailable and the offline seed-link flow is used.
 */

const TOKEN_KEY = 'oddly:guestToken';
const NAME_KEY = 'oddly:guestName';

export function multiplayerUrl(): string | null {
  const url = process.env.EXPO_PUBLIC_MULTIPLAYER_URL?.trim();
  if (url) return url;
  // Production web default: same host, secure socket. The deployed web app
  // serves its relay from the same origin at /api/ws (Vercel Function),
  // so no build-time env value is needed.
  if (typeof window !== 'undefined' && window.location?.protocol === 'https:') {
    return `wss://${window.location.hostname}/api/ws`;
  }
  return null;
}

export interface OnlineClient {
  connect(): void;
  close(): void;
  send(message: ClientMessage): void;
  onMessage(handler: (message: ServerMessage) => void): () => void;
  onStatus(handler: (status: 'connecting' | 'open' | 'closed') => void): () => void;
}

export async function getStoredGuest(): Promise<{ token: string | null; name: string }> {
  try {
    const [token, name] = await Promise.all([
      AsyncStorage.getItem(TOKEN_KEY),
      AsyncStorage.getItem(NAME_KEY),
    ]);
    return { token, name: name ?? '' };
  } catch {
    return { token: null, name: '' };
  }
}

export async function storeGuest(token: string, name?: string): Promise<void> {
  try {
    await AsyncStorage.setItem(TOKEN_KEY, token);
    if (name) await AsyncStorage.setItem(NAME_KEY, name);
  } catch {
    // Storage unavailable — the session still works, token just won't persist.
  }
}

export function createOnlineClient(): OnlineClient | null {
  const base = multiplayerUrl();
  if (!base) return null;
  const wsUrl = base.startsWith('ws://') || base.startsWith('wss://')
    ? base
    : `${base.replace(/^http/, 'ws').replace(/\/$/, '')}`;

  let socket: WebSocket | null = null;
  let closedByUser = false;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let keepaliveTimer: ReturnType<typeof setInterval> | null = null;
  /** Messages sent before the socket opens are queued and flushed on open,
   *  so auth → create/join issued right at first connect are not lost. */
  const outbox: ClientMessage[] = [];
  const messageHandlers = new Set<(message: ServerMessage) => void>();
  const statusHandlers = new Set<(status: 'connecting' | 'open' | 'closed') => void>();

  const emitStatus = (status: 'connecting' | 'open' | 'closed') => {
    for (const handler of statusHandlers) handler(status);
  };

  const connect = () => {
    if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) return;
    closedByUser = false;
    emitStatus('connecting');
    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl);
    } catch {
      scheduleReconnect();
      return;
    }
    socket = ws;
    // Keepalive: a ping every 25s stops idle proxies and the host from
    // dropping the socket, and forces a timely reconnect if the host
    // reaches its own connection limit (Vercel caps a socket at 300s).
    if (keepaliveTimer) clearInterval(keepaliveTimer);
    keepaliveTimer = setInterval(() => {
      if (socket === ws && ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(JSON.stringify({ type: 'ping' }));
        } catch {
          // Socket is closing; onclose handles reconnect.
        }
      }
    }, 25000);
    ws.onopen = () => {
      if (socket !== ws) return; // stale socket from an earlier connect
      emitStatus('open');
      while (outbox.length) {
        const queued = outbox.shift()!;
        try {
          ws.send(JSON.stringify(queued));
        } catch {
          outbox.unshift(queued);
          break;
        }
      }
    };
    ws.onmessage = (event) => {
      if (socket !== ws) return;
      try {
        const message = JSON.parse(String(event.data)) as ServerMessage;
        for (const handler of messageHandlers) handler(message);
      } catch {
        // Ignore malformed frames.
      }
    };
    ws.onclose = () => {
      if (socket !== ws) return; // a newer socket already owns the client
      if (keepaliveTimer) {
        clearInterval(keepaliveTimer);
        keepaliveTimer = null;
      }
      socket = null;
      emitStatus('closed');
      if (!closedByUser) scheduleReconnect();
    };
    ws.onerror = () => {
      if (socket !== ws) return;
      try {
        ws.close();
      } catch {
        // Already closed.
      }
    };
  };

  const scheduleReconnect = () => {
    if (reconnectTimer || closedByUser) return;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connect();
    }, 1500);
  };

  return {
    connect,
    close() {
      closedByUser = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = null;
      if (keepaliveTimer) {
        clearInterval(keepaliveTimer);
        keepaliveTimer = null;
      }
      try {
        socket?.close();
      } catch {
        // Ignore.
      }
      socket = null;
    },
    send(message: ClientMessage) {
      if (socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(message));
      } else if (!closedByUser) {
        outbox.push(message);
      }
    },
    onMessage(handler) {
      messageHandlers.add(handler);
      return () => {
        messageHandlers.delete(handler);
      };
    },
    onStatus(handler) {
      statusHandlers.add(handler);
      return () => {
        statusHandlers.delete(handler);
      };
    },
  };
}
