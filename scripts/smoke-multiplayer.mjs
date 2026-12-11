// Smoke test: host creates room, joiner joins by code, ready-up, host
// starts, host publishes a round, joiner receives a projected state with
// the secret word hidden, joiner sends an action, host gets the request.
import WebSocket from 'ws';

const URL = 'ws://localhost:4174';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function client(label) {
  const ws = new WebSocket(URL);
  const log = [];
  const waiters = [];
  ws.on('message', (raw) => {
    const msg = JSON.parse(String(raw));
    log.push(msg);
    for (let i = waiters.length - 1; i >= 0; i -= 1) {
      if (waiters[i].pred(msg)) { waiters[i].resolve(msg); waiters.splice(i, 1); }
    }
    console.log(`[${label}]`, JSON.stringify(msg).slice(0, 220));
  });
  const waitFor = (pred, labelText, timeoutMs = 5000) => new Promise((resolve, reject) => {
    const hit = log.find(pred);
    if (hit) return resolve(hit);
    const t = setTimeout(() => reject(new Error(`timeout waiting for ${labelText}`)), timeoutMs);
    waiters.push({ pred, resolve: (m) => { clearTimeout(t); resolve(m); } });
  });
  return { ws, log, waitFor, send: (m) => ws.send(JSON.stringify(m)) };
}

const session = {
  id: 's1', lane: 'friends', mode: 'odd-one-out', seed: 42, createdAt: Date.now(),
  roundNumber: 1, usedItemIds: [],
  players: [
    { id: 'p1', name: 'Host', avatar: 0, score: 0, ownPhone: true },
    { id: 'p2', name: 'Friend', avatar: 1, score: 0, ownPhone: true },
  ],
  ownPlayerIds: ['p1', 'p2'],
  settings: { impostors: 1, blindImpostor: false, timerSeconds: 0, spice: 'mild', category: 'food' },
  mySeatIndex: 0,
};
const round = {
  id: 'r1', mode: 'odd-one-out', stage: 'secret', roundNumber: 1,
  category: 'Food', word: 'PIZZA', decoyWord: 'BURGER',
  impostorIds: ['p2'], guesserId: 'p2', revealIndex: 0,
  clues: [], guessOptions: ['PIZZA', 'BURGER', 'PASTA'], guess: null, accusation: null, votes: {}, points: {},
  sourceIds: [],
};

const host = client('host');
await new Promise((r) => host.ws.on('open', r));
host.send({ type: 'auth.guest', name: 'Host' });
const hostWelcome = await host.waitFor((m) => m.type === 'welcome', 'host welcome');
console.log('host account', hostWelcome.accountId);

host.send({ type: 'room.create', session, round });
const created = await host.waitFor((m) => m.type === 'welcome' && m.room.code, 'room created');
const code = created.room.code;
console.log('ROOM CODE', code);
if (!/^[A-Z0-9]{6}$/.test(code)) throw new Error(`bad code ${code}`);

const guest = client('guest');
await new Promise((r) => guest.ws.on('open', r));
guest.send({ type: 'auth.guest', name: 'Friend' });
await guest.waitFor((m) => m.type === 'welcome', 'guest welcome');
guest.send({ type: 'room.join', code, name: 'Friend' });
const joined = await guest.waitFor((m) => m.type === 'welcome' && m.room.code === code && m.seatIndex === 1, 'guest joined seat 1');
console.log('guest seat', joined.seatIndex, 'projected word:', joined.round?.word);
if (joined.round && joined.round.word === 'PIZZA') throw new Error('SECRET LEAKED to joiner');

guest.send({ type: 'room.ready', ready: true });
await host.waitFor((m) => m.type === 'room.snapshot' && m.room.players.some((p) => p.ready), 'ready snapshot on host', 5000);

host.send({ type: 'host.start' });
host.send({ type: 'host.state', version: 2, session, round });
const guestState = await guest.waitFor((m) => m.type === 'state' && m.round, 'guest state after start + publish');
console.log('guest sees word:', guestState.round.word, 'stage:', guestState.round.stage);
if (guestState.round.word === 'PIZZA') throw new Error('SECRET LEAKED in state');

// Joiner (p2, revealIndex 0 is p1 so p2 cannot reveal; try a legal action:
// set-clue is allowed for own id per canPlayerAct)
guest.send({ type: 'action', action: { type: 'set-clue', playerId: 'p2', clue: 'cheesy' }, baseVersion: 2 });
await host.waitFor((m) => m.type === 'action.request', 'host receives action.request');
console.log('HOST GOT ACTION REQUEST OK');

const health = await (await fetch('http://localhost:4174/health')).json();
console.log('HEALTH', health);
console.log('SMOKE PASS');
host.ws.close(); guest.ws.close();
await wait(300);
process.exit(0);
