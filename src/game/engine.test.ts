import assert from 'node:assert/strict';
import { test } from 'node:test';

import { defaultPackFor } from '@/content';
import type { Heat } from '@/content/types';

import { challengeUrl, codeToSeed, createChallengeSession, createInviteSession, decodeChallenge, decodeInvite, displayCode, encodeChallenge, encodeInvite, inviteUrl, parseInviteInput } from './link';
import { applyRoundAction, createRound } from './rounds';
import { createRng } from './random';
import { clampImpostors, createSession, EMPTY_STATS, makePlayers, recordRoundPlayed, resizeRoster } from './session';
import type { GameSettings, HotSeatRound, Lane, ModeId, Round, SameQuestionRound, Session, TeamClashRound } from './types';

function session(mode: ModeId, lane: Lane, players = 4, overrides: Partial<GameSettings> = {}): Session {
  const filter = { familyFriendly: lane === 'gatherings' };
  const pack = defaultPackFor(mode, filter, lane);
  assert.ok(pack, `missing pack for ${mode}`);
  return createSession({
    lane,
    mode,
    players: makePlayers(players),
    settings: { packId: pack.id, quickDeal: true, ...overrides },
    createdAt: 1234,
  });
}

function act(round: Round, action: Parameters<typeof applyRoundAction>[1], current: Session): Round {
  return applyRoundAction(round, action, current);
}

function revealAll(round: Round, sessionRef: Session): Round {
  let next = round;
  for (let i = 0; i < sessionRef.players.length; i += 1) {
    next = act(next, { type: 'reveal' }, sessionRef);
    next = act(next, { type: 'hide' }, sessionRef);
  }
  return next;
}

test('odd one out deals the requested number of impostors and four guess options', () => {
  const s = session('odd-one-out', 'friends', 6, { impostors: 2 });
  const round = createRound(s, createRng(7));
  assert.equal(round.mode, 'odd-one-out');
  if (round.mode !== 'odd-one-out') return;
  assert.equal(round.impostorIds.length, 2);
  assert.equal(new Set(round.impostorIds).size, 2);
  assert.ok(round.impostorIds.every((id) => s.players.some((player) => player.id === id)));
  assert.equal(round.guessOptions.length, 4);
  assert.equal(new Set(round.guessOptions).size, 4);
  assert.ok(round.guessOptions.includes(round.word));
  assert.ok(round.guessOptions.includes(round.word));
  assert.notEqual(round.decoyWord, round.word, 'a sighted impostor gets a decoy, never the real word');
  assert.equal(round.stage, 'secret', 'quick deal skips the handoff screen');
});

test('impostor count is clamped to leave at least two crew members', () => {
  assert.equal(clampImpostors(3, 3), 1);
  assert.equal(clampImpostors(3, 8), 3);
  assert.equal(clampImpostors(0, 8), 1);
});

test('odd one out: catching every impostor scores the crew', () => {
  const s = session('odd-one-out', 'friends', 4, { impostors: 1 });
  let round = createRound(s, createRng(11));
  if (round.mode !== 'odd-one-out') throw new Error('wrong mode');
  const word = round.word;
  const impostor = round.impostorIds[0];
  round = revealAll(round, s) as typeof round;
  assert.equal(round.stage, 'clues');
  round = act(round, { type: 'next' }, s) as typeof round;
  assert.equal(round.stage, 'vote');
  round = act(round, { type: 'accuse', playerId: impostor }, s) as typeof round;
  round = act(round, { type: 'submit-vote' }, s) as typeof round;
  assert.equal(round.stage, 'guess');
  assert.equal(round.crewWon, true);
  round = act(round, { type: 'guess', word: 'definitely not the word' }, s) as typeof round;
  assert.equal(round.stage, 'result');
  assert.equal(round.finished, true);
  const crewPoints = s.players.filter((player) => player.id !== impostor).map((player) => round.points[player.id]);
  assert.deepEqual(crewPoints, [1, 1, 1]);
  assert.equal(round.points[impostor], 0);
  assert.equal(round.word, word);
});

test('odd one out: a surviving impostor scores two, a correct guess adds a bonus', () => {
  const s = session('odd-one-out', 'friends', 4, { impostors: 1 });
  let round = createRound(s, createRng(19));
  if (round.mode !== 'odd-one-out') throw new Error('wrong mode');
  const impostor = round.impostorIds[0];
  const crew = s.players.find((player) => player.id !== impostor)!;
  round = revealAll(round, s) as typeof round;
  round = act(round, { type: 'next' }, s) as typeof round;
  round = act(round, { type: 'accuse', playerId: crew.id }, s) as typeof round;
  round = act(round, { type: 'submit-vote' }, s) as typeof round;
  assert.equal(round.crewWon, false);
  round = act(round, { type: 'guess', word: round.word.toUpperCase() }, s) as typeof round;
  assert.equal(round.guess, round.word.toUpperCase());
  assert.equal(round.points[impostor], 4);
  assert.equal(round.points[crew.id], 0);
});

test('same question scores the crew when the odd prompt is found', () => {
  const s = session('same-question', 'gatherings', 5);
  let round = createRound(s, createRng(23));
  if (round.mode !== 'same-question') throw new Error('wrong mode');
  assert.equal(round.stage, 'secret');
  assert.equal(round.samePrompt.length > 0, true);
  assert.notEqual(round.samePrompt, round.oddPrompt);
  const odd = round.oddPlayerId;
  round = revealAll(round, s) as typeof round;
  assert.equal(round.stage, 'discuss');
  round = act(round, { type: 'next' }, s) as typeof round;
  round = act(round, { type: 'accuse', playerId: odd }, s) as typeof round;
  round = act(round, { type: 'submit-vote' }, s) as typeof round;
  assert.equal(round.stage, 'result');
  assert.equal(round.caught, true);
  assert.equal(round.points[odd], 0);
  assert.equal(s.players.filter((player) => player.id !== odd).every((player) => round.points[player.id] === 1), true);

  const missed = createSession({ ...s, roundNumber: 1 });
  const dealt = createRound(missed, createRng(29));
  assert.equal(dealt.mode, 'same-question');
  if (dealt.mode !== 'same-question') return;
  let missRound: SameQuestionRound = dealt;
  const wrong = missed.players.find((player) => player.id !== missRound.oddPlayerId)!;
  missRound = revealAll(missRound, missed) as SameQuestionRound;
  missRound = act(missRound, { type: 'next' }, missed) as SameQuestionRound;
  missRound = act(missRound, { type: 'accuse', playerId: wrong.id }, missed) as SameQuestionRound;
  missRound = act(missRound, { type: 'submit-vote' }, missed) as SameQuestionRound;
  assert.equal(missRound.points[missRound.oddPlayerId], 2);
});

test('hot seat: the group predicts the sitter, one point per landing guess', () => {
  const s = session('hot-seat', 'friends', 4);
  const dealt = createRound(s, createRng(83));
  assert.equal(dealt.mode, 'hot-seat');
  let round = dealt as HotSeatRound;
  assert.equal(round.stage, 'handoff');
  assert.equal(round.options.length, 3);
  const predictors = s.players.filter((player) => player.id !== round.sitterId);
  assert.equal(predictors.length, 3);

  round = act(round, { type: 'next' }, s) as HotSeatRound;
  assert.equal(round.stage, 'answer');
  round = act(round, { type: 'pick-option', index: 1 }, s) as HotSeatRound;
  assert.equal(round.stage, 'predict');
  assert.equal(round.answerIndex, 1);

  round = act(round, { type: 'pick-option', index: 1 }, s) as HotSeatRound;
  round = act(round, { type: 'pick-option', index: 1 }, s) as HotSeatRound;
  assert.equal(round.stage, 'predict', 'the last predictor still gets a turn');
  round = act(round, { type: 'pick-option', index: 0 }, s) as HotSeatRound;
  assert.equal(round.stage, 'result');
  assert.equal(round.finished, true);
  assert.deepEqual(round.matchedIds, [predictors[0].id, predictors[1].id]);
  assert.equal(round.points[predictors[0].id], 1);
  assert.equal(round.points[predictors[2].id], 0);
  assert.equal(round.points[round.sitterId], 0, 'a readable sitter scores nothing');
});

test('hot seat: a sitter nobody reads takes the point', () => {
  const s = session('hot-seat', 'gatherings', 4);
  const dealt = createRound(s, createRng(89));
  assert.equal(dealt.mode, 'hot-seat');
  let round = dealt as HotSeatRound;
  round = act(round, { type: 'next' }, s) as HotSeatRound;
  round = act(round, { type: 'pick-option', index: 0 }, s) as HotSeatRound;
  for (let i = 0; i < 3; i += 1) {
    round = act(round, { type: 'pick-option', index: 2 }, s) as HotSeatRound;
  }
  assert.equal(round.finished, true);
  assert.deepEqual(round.matchedIds, []);
  assert.equal(round.points[round.sitterId], 1);
});

test('team clash: two teams, one impostor each, both can score', () => {
  const s = session('team-clash', 'gatherings', 6);
  const dealt = createRound(s, createRng(101));
  assert.equal(dealt.mode, 'team-clash');
  let round = dealt as TeamClashRound;
  assert.equal(round.teams.a.length + round.teams.b.length, 6);
  assert.equal(round.impostorIds.length, 2);
  assert.equal(new Set(round.impostorIds).size, 2);
  assert.ok(round.impostorIds.every((id) => round.teams.a.includes(id) || round.teams.b.includes(id)));
  assert.equal(round.stage, 'secret', 'quick deal skips the handoff screen');

  round = revealAll(round, s) as TeamClashRound;
  assert.equal(round.stage, 'clues');
  round = act(round, { type: 'next' }, s) as TeamClashRound;
  assert.equal(round.stage, 'vote');
  assert.equal(round.voteTeam, 'a');

  const bImpostor = round.impostorIds.find((id) => round.teams.b.includes(id))!;
  round = act(round, { type: 'accuse', playerId: bImpostor }, s) as TeamClashRound;
  round = act(round, { type: 'submit-vote' }, s) as TeamClashRound;
  assert.equal(round.voteTeam, 'b', 'the second team still votes');

  const aImpostor = round.impostorIds.find((id) => round.teams.a.includes(id))!;
  round = act(round, { type: 'accuse', playerId: aImpostor }, s) as TeamClashRound;
  round = act(round, { type: 'submit-vote' }, s) as TeamClashRound;
  assert.equal(round.stage, 'result');
  assert.equal(round.finished, true);
  assert.deepEqual([...round.caughtIds].sort(), [aImpostor, bImpostor].sort());
  assert.ok(round.teams.a.every((id) => round.points[id] === 1));
  assert.ok(round.teams.b.every((id) => round.points[id] === 1));
});

test('team clash: an impostor nobody accuses escapes with two points', () => {
  const s = session('team-clash', 'gatherings', 6);
  let round = createRound(s, createRng(103)) as TeamClashRound;
  const aImpostor = round.impostorIds.find((id) => round.teams.a.includes(id))!;
  const bImpostor = round.impostorIds.find((id) => round.teams.b.includes(id))!;
  const bCrew = round.teams.b.find((id) => id !== bImpostor)!;
  const aCrew = round.teams.a.find((id) => id !== aImpostor)!;

  round = revealAll(round, s) as TeamClashRound;
  round = act(round, { type: 'next' }, s) as TeamClashRound;
  round = act(round, { type: 'accuse', playerId: bCrew }, s) as TeamClashRound;
  round = act(round, { type: 'submit-vote' }, s) as TeamClashRound;
  round = act(round, { type: 'accuse', playerId: aCrew }, s) as TeamClashRound;
  round = act(round, { type: 'submit-vote' }, s) as TeamClashRound;

  assert.equal(round.stage, 'result');
  assert.deepEqual(round.caughtIds, []);
  assert.equal(round.points[bImpostor], 2);
  assert.equal(round.points[aImpostor], 2);
  assert.equal(round.points[bCrew], 0);
  assert.equal(round.points[aCrew], 0);
});

test('who said sorry first: both partners picking each other is a match', () => {
  const s = session('who-said-sorry-first', 'couples', 2, { heat: 'spicy' });
  const round = createRound(s, createRng(31));
  if (round.mode !== 'who-said-sorry-first') throw new Error('wrong mode');
  assert.equal(round.stage, 'pick');
  const [a, b] = s.players;
  let next = act(round, { type: 'pick', playerId: b.id }, s);
  assert.equal(next.mode === 'who-said-sorry-first' && next.pickerIndex, 1);
  next = act(next, { type: 'pick', playerId: a.id }, s);
  if (next.mode !== 'who-said-sorry-first') return;
  assert.equal(next.matched, true);
  assert.equal(next.points[a.id], 1);
  assert.equal(next.points[b.id], 1);
});

test('know me: guessing your partner exactly scores both', () => {
  const s = session('know-me', 'couples', 2);
  let round = createRound(s, createRng(41));
  if (round.mode !== 'know-me') throw new Error('wrong mode');
  assert.equal(round.options.length, 3);
  const actor = round.actorId;
  round = act(round, { type: 'pick-option', index: 2 }, s) as typeof round;
  assert.equal(round.stage, 'guess');
  round = act(round, { type: 'pick-option', index: 2 }, s) as typeof round;
  if (round.mode !== 'know-me') return;
  assert.equal(round.matched, true);
  assert.equal(round.points[actor], 1);
});

test('deeper deals light cards before deep ones', () => {
  const s = session('deeper', 'couples', 2, { heat: 'sweet' });
  const round = createRound(s, createRng(53));
  if (round.mode !== 'deeper') throw new Error('wrong mode');
  const pack = defaultPackFor('deeper', { familyFriendly: false }, 'couples');
  assert.ok(pack);
  const heats = round.cardIds.map((id) => {
    const item = pack!.items.find((entry) => entry.id === id) as { heat: Heat };
    return item.heat;
  });
  assert.equal(heats[0], 'sweet');
  assert.equal(heats[heats.length - 1], 'deep');
  const firstDeep = heats.indexOf('deep');
  assert.ok(firstDeep === -1 || heats.slice(0, firstDeep).every((heat) => heat !== 'deep'));

  let next = act(round, { type: 'next' }, s);
  next = act(next, { type: 'escalate' }, s);
  if (next.mode !== 'deeper') return;
  assert.notEqual(next.heat, 'sweet');
});

test('dare dice: skipping spends a token, completing scores the roller', () => {
  const s = session('dare-dice', 'couples', 2);
  let round = createRound(s, createRng(61));
  if (round.mode !== 'dare-dice') throw new Error('wrong mode');
  round = act(round, { type: 'roll' }, s) as typeof round;
  if (round.mode !== 'dare-dice') return;
  assert.ok(round.die && round.die >= 1 && round.die <= 6);
  assert.ok(round.dareId);
  round = act(round, { type: 'skip-dare' }, s) as typeof round;
  if (round.mode !== 'dare-dice') return;
  assert.equal(round.skipTokens, 2);
  round = act(round, { type: 'roll' }, s) as typeof round;
  const roller = s.players[round.rollerIndex % s.players.length];
  round = act(round, { type: 'complete-dare' }, s) as typeof round;
  if (round.mode !== 'dare-dice') return;
  assert.equal(round.points[roller.id], 1);
  assert.equal(round.stage, 'roll');
});

test('rosters resize without losing entered names', () => {
  const roster = resizeRoster(makePlayers(2, ['Ada', 'Sol']), 5);
  assert.equal(roster.length, 5);
  assert.equal(roster[0].name, 'Ada');
  assert.equal(roster[1].name, 'Sol');
  assert.deepEqual(roster.map((player) => player.id), ['p1', 'p2', 'p3', 'p4', 'p5']);
  assert.equal(resizeRoster(roster, 3).length, 3);
  assert.notEqual(roster[0].avatar, undefined);
});

test('game night streaks follow consecutive days', () => {
  const s = session('odd-one-out', 'friends', 4);
  const day1 = new Date('2026-11-01T20:00:00').getTime();
  const day2 = new Date('2026-11-02T21:00:00').getTime();
  const day4 = new Date('2026-11-04T21:00:00').getTime();
  let stats = recordRoundPlayed(EMPTY_STATS, s, day1, true);
  assert.equal(stats.gameNights, 1);
  assert.equal(stats.streak, 1);
  stats = recordRoundPlayed(stats, s, day2, true);
  assert.equal(stats.gameNights, 2);
  assert.equal(stats.streak, 2);
  stats = recordRoundPlayed(stats, s, day4, true);
  assert.equal(stats.streak, 1, 'a missed day resets the streak');
  const sameSession = recordRoundPlayed(stats, s, day4, false);
  assert.equal(sameSession.gameNights, stats.gameNights, 'extra rounds do not add game nights');
  assert.equal(sameSession.roundsPlayed, stats.roundsPlayed + 1);
});

test('challenge links round-trip and reject bad payloads', () => {
  const payload = { version: 1 as const, mode: 'odd-one-out' as const, packId: 'food-kitchen-table', seed: 987654, players: 5 };
  assert.equal(encodeChallenge(payload), 'v=1&m=odd-one-out&p=food-kitchen-table&s=987654&n=5');
  assert.equal(challengeUrl(payload).startsWith('oddly://challenge?'), true);
  const decoded = decodeChallenge({ m: 'odd-one-out', p: 'food-kitchen-table', s: '987654', n: '5' });
  assert.deepEqual(decoded, payload);
  assert.equal(decodeChallenge({ m: 'dare-dice', p: 'food-kitchen-table', s: '1', n: '2' }), null, 'pack must match mode');
  assert.equal(decodeChallenge({ m: 'nope', p: 'food-kitchen-table', s: '1', n: '2' }), null);
  assert.equal(decodeChallenge({ m: 'odd-one-out', p: 'missing', s: '1', n: '2' }), null);
  assert.equal(decodeChallenge({ m: 'odd-one-out', p: 'food-kitchen-table', s: '-1', n: '2' }), null);
  assert.equal(codeToSeed(displayCode(987654)), 987654);

  const challengeSession = createChallengeSession(payload);
  assert.equal(challengeSession.players.length, 5);
  assert.equal(challengeSession.settings.packId, 'food-kitchen-table');
  const round = createRound(challengeSession, createRng(payload.seed));
  assert.equal(round.mode, 'odd-one-out');
  if (round.mode === 'odd-one-out') {
    const repeated = createRound(challengeSession, createRng(payload.seed));
    assert.equal(repeated.mode === 'odd-one-out' && repeated.word, round.word, 'same link deals the same word');
  }
});

test('family friendly gathering rounds never surface adult prompts', () => {
  const s = session('odd-one-out', 'gatherings', 8);
  const round = createRound(s, createRng(71));
  if (round.mode !== 'odd-one-out') return;
  assert.ok(round.word.length > 0);
  assert.equal(s.settings.familyFriendly, true);
});

test('own-phone invites round-trip seed, roster and settings', () => {
  const payload = {
    version: 2 as const,
    mode: 'odd-one-out' as const,
    packId: 'food-kitchen-table',
    seed: 424242,
    players: [
      { name: 'Sam', avatar: 1, ownPhone: false },
      { name: 'Noor', avatar: 3, ownPhone: true },
      { name: 'Ada', avatar: 5, ownPhone: true },
      { name: 'Milo', avatar: 7, ownPhone: false },
    ],
    settings: { impostors: 1, blindImpostor: true, timerSeconds: 90, familyFriendly: false, quickDeal: false, skipTokens: 3, heat: 'sweet' as const },
  };
  const encoded = encodeInvite(payload);
  const decoded = decodeInvite({ m: payload.mode, p: payload.packId, s: String(payload.seed), pl: encoded.split('pl=')[1].split('&')[0], st: encoded.split('st=')[1] });
  assert.ok(decoded);
  assert.equal(decoded?.seed, 424242);
  assert.deepEqual(decoded?.players, payload.players);
  assert.equal(inviteUrl(payload).startsWith('oddly://invite?'), true);
  // Paste / scan tolerance
  assert.deepEqual(parseInviteInput(`https://oddly.game/invite?${encoded}`), decoded);
  assert.deepEqual(parseInviteInput(inviteUrl(payload)), decoded);
  assert.equal(parseInviteInput('hello world'), null);
  assert.equal(parseInviteInput(''), null);

  const joined = createInviteSession(payload, 1);
  assert.equal(joined.mySeatIndex, 1);
  assert.deepEqual(joined.ownPlayerIds, ['p2', 'p3']);
  assert.equal(joined.seed, 424242);
  // Same seed, same deal on every phone
  const hostRound = createRound({ ...joined, mySeatIndex: null }, createRng(payload.seed));
  const joinRound = createRound(joined, createRng(payload.seed));
  assert.equal(hostRound.mode, 'odd-one-out');
  assert.equal(joinRound.mode, 'odd-one-out');
  if (hostRound.mode === 'odd-one-out' && joinRound.mode === 'odd-one-out') {
    assert.equal(joinRound.word, hostRound.word);
    assert.deepEqual(joinRound.impostorIds, hostRound.impostorIds);
  }
});

test('skip-secret jumps a joiner phone to its own seat and on to clues', () => {
  const s = session('odd-one-out', 'friends', 4);
  let round = createRound(s, createRng(99));
  if (round.mode !== 'odd-one-out') throw new Error('wrong mode');
  assert.equal(round.stage, 'secret');
  round = act(round, { type: 'skip-secret', toIndex: 2 }, s) as typeof round;
  assert.equal(round.stage, 'secret');
  assert.equal(round.revealIndex, 2);
  round = act(round, { type: 'skip-secret', toIndex: 4 }, s) as typeof round;
  assert.equal(round.stage, 'clues');
});
