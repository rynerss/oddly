import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { makeSession, makeRound } from './testFixtures';
import {
  canPlayerAct,
  makeRoomCode,
  normalizeRoomCode,
  parseRoomInput,
  projectRound,
  roomUrl,
} from './protocol';
import type { Session } from './types';

function session(): Session {
  return makeSession({ playerCount: 4 });
}

describe('projectRound — odd-one-out secrets', () => {
  it('shows crew their word, impostor the decoy, others nothing', () => {
    const s = session();
    // Reveal seat 1 (p2), who IS the impostor in the fixture.
    const round = makeRound('odd-one-out', s, { stage: 'secret', revealIndex: 1 });
    const impIndex = 1;
    const roundForCrew = makeRound('odd-one-out', s, { stage: 'secret', revealIndex: 0 });

    const crewView = projectRound(s, roundForCrew, 0);
    assert.equal(crewView.mode, 'odd-one-out');
    if (crewView.mode === 'odd-one-out') {
      assert.equal(crewView.word, round.word);
      assert.deepEqual(crewView.impostorIds, []);
    }

    const impView = projectRound(s, round, impIndex);
    if (impView.mode === 'odd-one-out') {
      assert.equal(impView.word, round.decoyWord);
      assert.notEqual(impView.word, round.word);
      assert.deepEqual(impView.impostorIds, [s.players[impIndex].id]);
    }

    // A bystander at a different seat (not the reveal owner) sees nothing.
    const other = projectRound(s, round, 2);
    if (other.mode === 'odd-one-out') {
      assert.equal(other.word, '…');
      assert.deepEqual(other.impostorIds, []);
    }
    // Watcher (null seat) sees nothing either.
    const watcher = projectRound(s, round, null);
    if (watcher.mode === 'odd-one-out') assert.equal(watcher.word, '…');
  });

  it('hides impostorIds and the guess before the reveal', () => {
    const s = session();
    const round = makeRound('odd-one-out', s, { stage: 'vote' });
    const view = projectRound(s, round, 0);
    if (view.mode === 'odd-one-out') {
      assert.deepEqual(view.impostorIds, []);
      assert.equal(view.word, '…');
      assert.equal(view.guess, null);
    }
  });

  it('reveals everything at result', () => {
    const s = session();
    const round = makeRound('odd-one-out', s, { stage: 'result' });
    const view = projectRound(s, round, 0);
    if (view.mode === 'odd-one-out') {
      assert.equal(view.word, round.word);
      assert.deepEqual(view.impostorIds, round.impostorIds);
    }
  });
});

describe('projectRound — same-question secrets', () => {
  it('gives the odd player only the odd prompt, others only the same prompt', () => {
    const s = session();
    const round = makeRound('same-question', s, { stage: 'secret', revealIndex: 0 });
    const oddIndex = s.players.findIndex((player) => player.id === round.oddPlayerId);
    const ownerRound = makeRound('same-question', s, {
      stage: 'secret',
      revealIndex: oddIndex,
    });
    const oddView = projectRound(s, ownerRound, oddIndex);
    if (oddView.mode === 'same-question') {
      assert.equal(oddView.samePrompt, round.oddPrompt);
      assert.equal(oddView.oddPrompt, '…');
    }
    const crewIndex = oddIndex === 0 ? 1 : 0;
    const crewRound = makeRound('same-question', s, { stage: 'secret', revealIndex: crewIndex });
    const crewView = projectRound(s, crewRound, crewIndex);
    if (crewView.mode === 'same-question') {
      assert.equal(crewView.samePrompt, round.samePrompt);
      assert.equal(crewView.oddPrompt, '…');
    }
  });
});

describe('projectRound — couples privacy', () => {
  it('hides seamless picks from the non-picker until result', () => {
    const s = session();
    const round = makeRound('who-said-sorry-first', s, {
      stage: 'pick',
      pickerIndex: 0,
      picks: { p1: 'p2' },
    });
    const otherView = projectRound(s, round, 1);
    if (otherView.mode === 'who-said-sorry-first') {
      assert.equal(otherView.picks.p1, '…');
    }
    const ownView = projectRound(s, round, 0);
    if (ownView.mode === 'who-said-sorry-first') {
      assert.equal(ownView.picks.p1, 'p2');
    }
  });

  it('hides the know-me answer from the guesser', () => {
    const s = session();
    const round = makeRound('know-me', s, { stage: 'guess', answerIndex: 2 });
    const actorIndex = s.players.findIndex((player) => player.id === round.actorId);
    const guesserIndex = actorIndex === 0 ? 1 : 0;
    const guesserView = projectRound(s, round, guesserIndex);
    if (guesserView.mode === 'know-me') assert.equal(guesserView.answerIndex, null);
    const actorView = projectRound(s, round, actorIndex);
    if (actorView.mode === 'know-me') assert.equal(actorView.answerIndex, 2);
  });
});

describe('canPlayerAct', () => {
  const s = session();

  it('only the secret owner may reveal/hide', () => {
    const round = makeRound('odd-one-out', s, { stage: 'secret', revealIndex: 1 });
    assert.equal(canPlayerAct(s, round, 1, { type: 'reveal' }), true);
    assert.equal(canPlayerAct(s, round, 0, { type: 'reveal' }), false);
    assert.equal(canPlayerAct(s, round, 1, { type: 'hide' }), true);
    assert.equal(canPlayerAct(s, round, 2, { type: 'hide' }), false);
  });

  it('couples picks are picker-only and self-picks are refused', () => {
    const round = makeRound('who-said-sorry-first', s, { stage: 'pick', pickerIndex: 0 });
    assert.equal(canPlayerAct(s, round, 0, { type: 'pick', playerId: 'p2' }), true);
    assert.equal(canPlayerAct(s, round, 1, { type: 'pick', playerId: 'p2' }), false);
    assert.equal(canPlayerAct(s, round, 0, { type: 'pick', playerId: 'p1' }), false);
  });

  it('know-me answers are actor-only, guesses partner-only', () => {
    const answerRound = makeRound('know-me', s, { stage: 'answer' });
    const actorIndex = s.players.findIndex((player) => player.id === answerRound.actorId);
    const partnerIndex = actorIndex === 0 ? 1 : 0;
    assert.equal(canPlayerAct(s, answerRound, actorIndex, { type: 'pick-option', index: 0 }), true);
    assert.equal(canPlayerAct(s, answerRound, partnerIndex, { type: 'pick-option', index: 0 }), false);

    const guessRound = makeRound('know-me', s, { stage: 'guess', answerIndex: 1 });
    assert.equal(canPlayerAct(s, guessRound, partnerIndex, { type: 'pick-option', index: 1 }), true);
    assert.equal(canPlayerAct(s, guessRound, actorIndex, { type: 'pick-option', index: 1 }), false);
  });

  it('only the guesser may guess; host-only stages are refused for players', () => {
    const round = makeRound('odd-one-out', s, { stage: 'guess' });
    const guesserIndex = s.players.findIndex((player) => player.id === round.guesserId);
    assert.equal(canPlayerAct(s, round, guesserIndex, { type: 'guess', word: 'x' }), true);
    assert.equal(canPlayerAct(s, round, guesserIndex === 0 ? 1 : 0, { type: 'guess', word: 'x' }), false);
    assert.equal(canPlayerAct(s, round, guesserIndex, { type: 'submit-vote' }), false);
    assert.equal(canPlayerAct(s, round, guesserIndex, { type: 'end' }), false);
  });
});

describe('room codes', () => {
  it('makes 6-char unambiguous codes', () => {
    const code = makeRoomCode();
    assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/);
  });

  it('normalizes and parses pasted/scanned input', () => {
    assert.equal(normalizeRoomCode(' ab-cd12 '), 'ABCD12');
    assert.equal(parseRoomInput(roomUrl('XYZ234')), 'XYZ234');
    assert.equal(parseRoomInput('xyz 234'), 'XYZ234');
    assert.equal(parseRoomInput('oddly://room?code=QWERTY'), 'QWERTY');
    assert.equal(parseRoomInput('not a code!!'), null);
  });
});
