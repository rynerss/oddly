import type { Store } from './db.js';
import type { RoomRecord } from './db.js';
import {
  canPlayerAct,
  makeRoomCode,
  normalizeRoomCode,
  projectState,
  type PublishedState,
  type RoomPlayer,
  type RoomSnapshot,
  type RoundAction,
  type Session,
} from '../../src/game/protocol.js';

export interface LiveClient {
  accountId: string;
  send(message: unknown): void;
}

/**
 * Live room registry. The store (Neon or memory) is the source of truth
 * for accounts/rooms/snapshots; this layer keeps the live socket set so
 * presence and relay are O(room size), and rehydrates rooms from the
 * store on demand so a reconnecting player (or a restarted server)
 * picks the room back up.
 */
export class RoomManager {
  private live = new Map<string, RoomRecord>();
  private clients = new Map<string, Map<string, LiveClient>>(); // code -> accountId -> client
  private membership = new Map<string, string>(); // accountId -> code

  constructor(
    private readonly store: Store,
    private readonly random: () => number = Math.random,
  ) {}

  /** Attach a socket (presence: online = true) and return the room. */
  async attach(code: string, accountId: string, client: LiveClient): Promise<RoomRecord | null> {
    const room = await this.load(code);
    if (!room) return null;
    let members = this.clients.get(room.code);
    if (!members) {
      members = new Map();
      this.clients.set(room.code, members);
    }
    members.set(accountId, client);
    this.membership.set(accountId, room.code);
    const seat = room.players.find((player) => player.accountId === accountId);
    if (seat) seat.online = true;
    await this.persist(room);
    this.broadcast(room, () => ({
      type: 'room.snapshot',
      room: this.snapshot(room),
    }), client);
    return room;
  }

  detach(accountId: string, client?: LiveClient): void {
    const code = this.membership.get(accountId);
    if (!code) return;
    // A stale socket closing must not unregister a newer socket for the
    // same account (reconnect / second tab). Only the currently
    // registered client may detach the seat.
    const members = this.clients.get(code);
    if (client && members && members.get(accountId) && members.get(accountId) !== client) return;
    // Keep membership so a reconnect (or server restart) can resume the
    // seat via auth.guest; only an explicit room.leave frees the seat.
    members?.delete(accountId);
    const room = this.live.get(code);
    if (room) {
      const seat = room.players.find((player) => player.accountId === accountId);
      if (seat) seat.online = false;
      void this.persist(room);
      this.broadcast(room, null);
    }
  }

  seatIndexOf(room: RoomRecord, accountId: string): number | null {
    const index = room.players.findIndex((player) => player.accountId === accountId);
    return index >= 0 ? index : null;
  }

  roomOf(accountId: string): RoomRecord | null {
    const code = this.membership.get(accountId);
    return code ? this.live.get(code) ?? null : null;
  }

  /** Resume a seat after reconnect / server restart (membership may be lost in memory). */
  async resume(accountId: string): Promise<RoomRecord | null> {
    const live = this.roomOf(accountId);
    if (live && live.status !== 'ended') return live;
    const stored = await this.store.findRoomByAccount(accountId);
    if (!stored || stored.status === 'ended') return null;
    this.live.set(stored.code, stored);
    this.membership.set(accountId, stored.code);
    return stored;
  }

  async createRoom(hostAccountId: string, hostName: string, session: Session, state: PublishedState | null): Promise<RoomRecord> {
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const code = makeRoomCode(this.random);
      if (await this.store.getRoom(code)) continue;
      const now = Date.now();
      const players: RoomPlayer[] = session.players.map((player, index) => ({
        playerId: player.id,
        name: player.name,
        avatar: player.avatar,
        accountId: index === 0 ? hostAccountId : undefined,
        online: index === 0,
        ready: index === 0,
        host: index === 0,
      }));
      const record: RoomRecord = {
        code,
        status: 'lobby',
        mode: session.mode,
        hostAccountId,
        players,
        version: 1,
        state,
        createdAt: now,
        updatedAt: now,
      };
      await this.store.createRoom(record);
      this.live.set(code, record);
      return record;
    }
    throw new Error('Could not allocate a room code');
  }

  async joinRoom(
    codeRaw: string,
    accountId: string,
    displayName: string,
    requestedSeat: number | null | undefined,
  ): Promise<{ room: RoomRecord; seatIndex: number | null }> {
    const code = normalizeRoomCode(codeRaw);
    const room = await this.load(code);
    if (!room) throw new RoomError('room.notFound', 'That room code was not found.');
    if (room.status === 'ended') throw new RoomError('room.ended', 'That game has ended. Ask the host for a new code.');

    let seatIndex: number | null = null;
    const already = room.players.findIndex((player) => player.accountId === accountId);
    if (already >= 0) {
      seatIndex = already;
    } else {
      // Prefer the named seat if it is free, else the first free seat.
      const free = (playerIndex: number) => !room.players[playerIndex].accountId;
      const wanted = typeof requestedSeat === 'number' && requestedSeat > 0 && room.players[requestedSeat] && free(requestedSeat)
        ? requestedSeat
        : room.players.findIndex((_, index) => index > 0 && free(index));
      if (wanted >= 0) {
        seatIndex = wanted;
        room.players[wanted].accountId = accountId;
        room.players[wanted].name = displayName.trim() || room.players[wanted].name;
        room.players[wanted].ready = false;
      }
      // No free seat: watcher (seatIndex stays null) — may watch, not act.
    }
    room.updatedAt = Date.now();
    await this.persist(room);
    return { room, seatIndex };
  }

  setReady(accountId: string, ready: boolean): void {
    const room = this.roomOf(accountId);
    if (!room) return;
    const seat = room.players.find((player) => player.accountId === accountId);
    if (!seat || seat.host) return;
    seat.ready = ready;
    room.updatedAt = Date.now();
    void this.persist(room);
    this.broadcast(room, () => ({ type: 'room.snapshot', room: this.snapshot(room) }));
  }

  canStart(room: RoomRecord): boolean {
    if (room.status !== 'lobby') return false;
    // Joiners who took a seat must confirm ready; pass-the-phone seats
    // (no account bound) do not block the host.
    return room.players.every((player) => player.host || !player.accountId || player.ready);
  }

  start(accountId: string): RoomRecord {
    const room = this.requireHostRoom(accountId);
    if (!this.canStart(room)) {
      throw new RoomError('room.notReady', 'Waiting for everyone to join and tap ready.');
    }
    room.status = 'playing';
    room.updatedAt = Date.now();
    void this.persist(room);
    this.broadcast(room, () => ({ type: 'room.snapshot', room: this.snapshot(room) }));
    return room;
  }

  publishState(accountId: string, version: number, state: PublishedState): RoomRecord {
    const room = this.requireHostRoom(accountId);
    if (room.status === 'ended') throw new RoomError('room.ended', 'That game has ended.');
    if (version <= room.version) {
      throw new RoomError('state.stale', 'That state is older than the room version.');
    }
    room.state = state;
    room.version = version;
    room.updatedAt = Date.now();
    void this.persist(room);
    this.broadcastState(room);
    return room;
  }

  /**
   * Forward a player action to the host after the fast server-side
   * authorization check (the host re-validates against its true round
   * before applying — defense in depth).
   */
  forwardAction(accountId: string, action: RoundAction, baseVersion: number): void {
    const room = this.roomOf(accountId);
    if (!room) throw new RoomError('room.notFound', 'You are not in a room.');
    if (room.status !== 'playing') throw new RoomError('room.notPlaying', 'The game has not started yet.');
    const seatIndex = this.seatIndexOf(room, accountId);
    if (seatIndex === null) throw new RoomError('action.forbidden', 'Watchers cannot act.');
    if (!room.state?.round || !room.state.session) return;
    if (!canPlayerAct(room.state.session, room.state.round, seatIndex, action)) {
      throw new RoomError('action.forbidden', 'It is not your turn for that.');
    }
    const host = this.clients.get(room.code)?.get(room.hostAccountId);
    if (!host) throw new RoomError('host.offline', 'The host is not connected right now.');
    host.send({ type: 'action.request', fromAccountId: accountId, action, baseVersion });
  }

  end(accountId: string): void {
    const room = this.requireHostRoom(accountId);
    room.status = 'ended';
    room.updatedAt = Date.now();
    void this.persist(room);
    this.broadcast(room, () => ({ type: 'room.snapshot', room: this.snapshot(room) }));
  }

  leave(accountId: string, client?: LiveClient): void {
    const code = this.membership.get(accountId);
    if (!code) return;
    const members = this.clients.get(code);
    // Same stale-socket guard as detach: only the registered client
    // (or a call with no client identity) may free the seat.
    if (client && members && members.get(accountId) && members.get(accountId) !== client) return;
    this.membership.delete(accountId);
    members?.delete(accountId);
    const room = this.live.get(code);
    if (!room) return;
    const seat = room.players.find((player) => player.accountId === accountId);
    if (seat && !seat.host) {
      // Free the seat so someone else can claim it; host seat stays bound.
      seat.accountId = undefined;
      seat.online = false;
      seat.ready = false;
    } else if (seat) {
      seat.online = false;
    }
    room.updatedAt = Date.now();
    void this.persist(room);
    this.broadcast(room, () => ({ type: 'room.snapshot', room: this.snapshot(room) }));
  }

  snapshot(room: RoomRecord): RoomSnapshot {
    return {
      code: room.code,
      status: room.status,
      mode: room.mode,
      players: room.players,
      version: room.version,
      createdAt: room.createdAt,
    };
  }

  /** Per-seat projection of the stored true state. */
  projectedFor(room: RoomRecord, accountId: string): PublishedState | null {
    if (!room.state) return null;
    const seatIndex = this.seatIndexOf(room, accountId);
    return projectState(room.state, seatIndex);
  }

  private requireHostRoom(accountId: string): RoomRecord {
    const room = this.roomOf(accountId);
    if (!room) throw new RoomError('room.notFound', 'You are not in a room.');
    if (room.hostAccountId !== accountId) throw new RoomError('room.forbidden', 'Only the host can do that.');
    return room;
  }

  private async load(code: string): Promise<RoomRecord | null> {
    const cached = this.live.get(code);
    if (cached) return cached;
    const stored = await this.store.getRoom(code);
    if (stored) this.live.set(code, stored);
    return stored;
  }

  private async persist(room: RoomRecord): Promise<void> {
    this.live.set(room.code, room);
    await this.store.saveRoom(room).catch(() => {});
  }

  private broadcast(room: RoomRecord, make: (() => unknown) | null, except?: LiveClient): void {
    const members = this.clients.get(room.code);
    if (!members) return;
    for (const client of members.values()) {
      if (except && client === except) continue;
      if (make) client.send(make());
      else client.send({ type: 'room.snapshot', room: this.snapshot(room) });
    }
  }

  private broadcastState(room: RoomRecord): void {
    const members = this.clients.get(room.code);
    if (!members || !room.state) return;
    for (const [accountId, client] of members.entries()) {
      if (accountId === room.hostAccountId) continue; // host owns the truth
      client.send({
        type: 'state',
        version: room.version,
        session: room.state.session,
        round: projectState(room.state, this.seatIndexOf(room, accountId)).round,
      });
    }
  }
}

export class RoomError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'RoomError';
  }
}
