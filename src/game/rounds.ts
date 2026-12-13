import { filteredItems, getPack } from '@/content';
import type { CardItem, ContentPack, DareItem, Heat, KnowMeItem, PackItem, PromptItem, QuestionPairItem, WordItem } from '@/content/types';

import { clampImpostors } from './session';
import { pick, pickMany, shuffle, type Rng } from './random';
import {
  scoreHotSeat,
  scoreKnowMe,
  scoreOddOneOut,
  scoreOddOneOutTwo,
  scoreSameQuestion,
  scoreTeamClash,
  scoreWhoSaidSorry,
} from './scoring';
import type {
  DeeperRound,
  HotSeatRound,
  KnowMeRound,
  OddOneOutRound,
  OddOneOutTwoRound,
  Player,
  Round,
  RoundAction,
  SameQuestionRound,
  Session,
  TeamClashRound,
  TeamId,
  WhoSaidSorryRound,
} from './types';

const HEAT_ORDER: Heat[] = ['sweet', 'spicy', 'deep'];

export class MissingContentError extends Error {
  constructor(packId: string) {
    super(`No playable items for pack "${packId}" with the current filter`);
    this.name = 'MissingContentError';
  }
}

function zeroPoints(players: Player[]): Record<string, number> {
  return Object.fromEntries(players.map((player) => [player.id, 0]));
}

function requirePack(session: Session): ContentPack {
  const pack = getPack(session.settings.packId);
  if (!pack) throw new MissingContentError(session.settings.packId);
  return pack;
}

function usableItems(pack: ContentPack, session: Session): PackItem[] {
  const filter = {
    familyFriendly: session.settings.familyFriendly,
    heat: session.mode === 'deeper' ? ('deep' as Heat) : session.settings.heat,
  };
  const all = filteredItems(pack, filter);
  const unused = all.filter((item) => !session.usedItemIds.includes(item.id));
  return unused.length ? unused : all;
}

function drawWords(session: Session, pack: ContentPack, rng: Rng): WordItem {
  if (pack.kind !== 'words') throw new MissingContentError(pack.id);
  const pool = usableItems(pack, session).filter((item): item is WordItem => pack.kind === 'words' && 'category' in item);
  if (!pool.length) throw new MissingContentError(pack.id);
  return pick(pool, rng);
}

export function createRound(session: Session, rng: Rng): Round {
  const pack = requirePack(session);
  const players = session.players;
  const base = {
    id: `${session.id}-r${session.roundNumber + 1}`,
    packId: pack.id,
    roundNumber: session.roundNumber + 1,
    points: zeroPoints(players),
    finished: false,
  };

  switch (session.mode) {
    case 'odd-one-out': {
      const word = drawWords(session, pack, rng);
      const impostors = clampImpostors(session.settings.impostors, players.length);
      const impostorIds = pickMany(players, impostors, rng).map((player) => player.id);
      const wordPool = usableItems(pack, session).filter(
        (item): item is WordItem => 'category' in item && item.id !== word.id,
      );
      const sameCategory = wordPool.filter((item) => item.category === word.category);
      // Same-category decoys keep the impostor's guess a real decision.
      const distractors = pickMany(sameCategory.length >= 3 ? sameCategory : wordPool, 3, rng).map(
        (item) => item.text,
      );
      const decoyWord = pick(sameCategory.length ? sameCategory : wordPool, rng).text;
      const round: OddOneOutRound = {
        ...base,
        mode: 'odd-one-out',
        stage: session.settings.quickDeal ? 'secret' : 'handoff',
        word: word.text,
        decoyWord,
        category: word.category,
        impostorIds,
        revealIndex: 0,
        secretVisible: false,
        accusedIds: [],
        clues: {},
        guesserId: impostorIds[0],
        guess: null,
        caughtIds: [],
        crewWon: false,
        guessOptions: shuffle([word.text, ...distractors], rng),
        sourceIds: [word.id],
      };
      return round;
    }
    case 'odd-one-out-two': {
      if (pack.kind !== 'words') throw new MissingContentError(pack.id);
      const pool = usableItems(pack, session).filter(
        (item): item is WordItem => 'category' in item,
      );
      const byCategory = new Map<string, WordItem[]>();
      for (const item of pool) {
        const group = byCategory.get(item.category) ?? [];
        group.push(item);
        byCategory.set(item.category, group);
      }
      const triples = shuffle(
        Array.from(byCategory.values()).filter((group) => group.length >= 3),
        rng,
      );
      if (!triples.length) throw new MissingContentError(pack.id);
      const triple = triples[0].slice(0, 3);
      // The stranger comes from a different category, so three words agree.
      const strangers = pool.filter((item) => item.category !== triple[0].category);
      if (!strangers.length) throw new MissingContentError(pack.id);
      const stranger = pick(strangers, rng);
      const words = shuffle([...triple.map((item) => item.text), stranger.text], rng);
      const round: OddOneOutTwoRound = {
        ...base,
        mode: 'odd-one-out-two',
        stage: 'pick',
        words,
        oddIndex: words.indexOf(stranger.text),
        pickedIndex: null,
        matched: false,
        category: triple[0].category,
        sourceIds: [...triple.map((item) => item.id), stranger.id],
      };
      return round;
    }
    case 'same-question': {
      const pool = usableItems(pack, session).filter(
        (item): item is QuestionPairItem => 'same' in item,
      );
      if (!pool.length) throw new MissingContentError(pack.id);
      const pair = pick(pool, rng);
      const round: SameQuestionRound = {
        ...base,
        mode: 'same-question',
        stage: session.settings.quickDeal ? 'secret' : 'handoff',
        samePrompt: pair.same,
        oddPrompt: pair.odd,
        category: pair.category,
        oddPlayerId: pick(players, rng).id,
        revealIndex: 0,
        secretVisible: false,
        accusedId: null,
        caught: false,
        sourceIds: [pair.id],
      };
      return round;
    }
    case 'hot-seat': {
      const pool = usableItems(pack, session).filter(
        (item): item is KnowMeItem => 'options' in item,
      );
      if (!pool.length) throw new MissingContentError(pack.id);
      const item = pick(pool, rng);
      const round: HotSeatRound = {
        ...base,
        mode: 'hot-seat',
        stage: 'handoff',
        question: item.text,
        options: item.options,
        sitterId: players[session.roundNumber % players.length].id,
        answerIndex: null,
        guesses: {},
        predictIndex: 0,
        matchedIds: [],
        sourceIds: [item.id],
      };
      return round;
    }
    case 'team-clash': {
      const word = drawWords(session, pack, rng);
      const teams: Record<TeamId, string[]> = { a: [], b: [] };
      players.forEach((player, index) => {
        teams[index % 2 === 0 ? 'a' : 'b'].push(player.id);
      });
      if (!teams.b.length) teams.b = [...teams.a];
      const impostorIds = (['a', 'b'] as TeamId[])
        .map((team) => {
          const members = teams[team]
            .map((id) => players.find((player) => player.id === id))
            .filter((player): player is Player => Boolean(player));
          return members.length ? pick(members, rng).id : null;
        })
        .filter((id): id is string => Boolean(id));
      const round: TeamClashRound = {
        ...base,
        mode: 'team-clash',
        stage: session.settings.quickDeal ? 'secret' : 'handoff',
        word: word.text,
        category: word.category,
        teams,
        impostorIds,
        revealIndex: 0,
        secretVisible: false,
        voteTeam: 'a',
        accusations: { a: null, b: null },
        caughtIds: [],
        sourceIds: [word.id],
      };
      return round;
    }
    case 'who-said-sorry-first': {
      const pool = usableItems(pack, session).filter((item): item is PromptItem => 'text' in item);
      if (!pool.length) throw new MissingContentError(pack.id);
      const prompt = pick(pool, rng);
      return {
        ...base,
        mode: 'who-said-sorry-first',
        stage: 'pick',
        prompt: prompt.text,
        picks: {},
        pickerIndex: 0,
        matched: false,
        sourceIds: [prompt.id],
      };
    }
    case 'know-me': {
      const pool = usableItems(pack, session).filter(
        (item): item is KnowMeItem => 'options' in item,
      );
      if (!pool.length) throw new MissingContentError(pack.id);
      const item = pick(pool, rng);
      return {
        ...base,
        mode: 'know-me',
        stage: 'answer',
        question: item.text,
        options: item.options,
        actorId: players[session.roundNumber % players.length].id,
        answerIndex: null,
        guessIndex: null,
        matched: false,
        sourceIds: [item.id],
      };
    }
    case 'deeper': {
      if (pack.kind !== 'cards') throw new MissingContentError(pack.id);
      const startRank = HEAT_ORDER.indexOf(session.settings.heat);
      const tiers = HEAT_ORDER.slice(Math.max(0, startRank));
      const deck: CardItem[] = tiers.flatMap((heat) =>
        shuffle(
          usableItems(pack, session).filter((item): item is CardItem => 'heat' in item && item.heat === heat),
          rng,
        ),
      );
      if (!deck.length) throw new MissingContentError(pack.id);
      const round: DeeperRound = {
        ...base,
        mode: 'deeper',
        stage: 'card',
        heat: deck[0].heat,
        cardIds: deck.map((card) => card.id),
        cardIndex: 0,
        escalated: false,
        endedByUser: false,
        sourceIds: deck.map((card) => card.id),
      };
      return round;
    }
    case 'dare-dice': {
      if (pack.kind !== 'dares') throw new MissingContentError(pack.id);
      return {
        ...base,
        mode: 'dare-dice',
        stage: 'roll',
        rollerIndex: session.roundNumber % players.length,
        die: null,
        dareId: null,
        completed: [],
        skipped: [],
        skipTokens: session.settings.skipTokens,
        sourceIds: [],
      };
    }
    default:
      throw new Error(`Mode ${session.mode} has no round engine in this build`);
  }
}

export function currentTurnPlayer(round: Round, session: Session): Player {
  switch (round.mode) {
    case 'odd-one-out':
    case 'same-question':
    case 'team-clash':
      return session.players[Math.min(round.revealIndex, session.players.length - 1)];
    case 'hot-seat': {
      if (round.stage === 'handoff' || round.stage === 'answer') {
        return session.players.find((player) => player.id === round.sitterId) ?? session.players[0];
      }
      const predictors = session.players.filter((player) => player.id !== round.sitterId);
      return predictors[Math.min(round.predictIndex, predictors.length - 1)] ?? session.players[0];
    }
    case 'who-said-sorry-first':
      return session.players[Math.min(round.pickerIndex, session.players.length - 1)];
    case 'know-me': {
      const actor = session.players.find((player) => player.id === round.actorId);
      const partner = session.players.find((player) => player.id !== round.actorId);
      return round.stage === 'answer' ? actor ?? session.players[0] : partner ?? session.players[1];
    }
    case 'dare-dice':
      return session.players[round.rollerIndex % session.players.length];
    default:
      return session.players[0];
  }
}

export function applyRoundAction(round: Round, action: RoundAction, session: Session): Round {
  switch (round.mode) {
    case 'odd-one-out':
      return applyOddOneOut(round, action, session);
    case 'odd-one-out-two':
      return applyOddOneOutTwo(round, action, session);
    case 'same-question':
      return applySameQuestion(round, action, session);
    case 'hot-seat':
      return applyHotSeat(round, action, session);
    case 'team-clash':
      return applyTeamClash(round, action, session);
    case 'who-said-sorry-first':
      return applyWhoSaidSorry(round, action, session);
    case 'know-me':
      return applyKnowMe(round, action, session);
    case 'deeper':
      return applyDeeper(round, action, session);
    case 'dare-dice':
      return applyDareDice(round, action, session);
    default:
      return round;
  }
}

function advanceSecret<T extends 'clues' | 'discuss'>(
  round: { revealIndex: number; secretVisible: boolean },
  playerCount: number,
  quickDeal: boolean,
  doneStage: T,
): { revealIndex: number; secretVisible: boolean; stage: 'handoff' | 'secret' | T } {
  if (round.revealIndex >= playerCount - 1) {
    return { revealIndex: round.revealIndex, secretVisible: false, stage: doneStage };
  }
  return {
    revealIndex: round.revealIndex + 1,
    secretVisible: false,
    stage: quickDeal ? 'secret' : 'handoff',
  };
}

function applyOddOneOut(round: OddOneOutRound, action: RoundAction, session: Session): OddOneOutRound {
  if (round.stage === 'result') return round;

  if (action.type === 'set-clue') {
    return { ...round, clues: { ...round.clues, [action.playerId]: action.clue.slice(0, 24) } };
  }
  if (action.type === 'reveal' && round.stage === 'secret') {
    return { ...round, secretVisible: true };
  }
  if (action.type === 'hide' && round.stage === 'secret') {
    const next = advanceSecret(round, session.players.length, session.settings.quickDeal, 'clues');
    return { ...round, ...next };
  }
  if (action.type === 'next' && round.stage === 'handoff') {
    return { ...round, stage: 'secret', secretVisible: false };
  }
  if ((action.type === 'next' || action.type === 'start-clues') && round.stage === 'clues') {
    return { ...round, stage: 'vote' };
  }
  if (action.type === 'accuse' && round.stage === 'vote') {
    const already = round.accusedIds.includes(action.playerId);
    const limit = round.impostorIds.length;
    const accusedIds = already
      ? round.accusedIds.filter((id) => id !== action.playerId)
      : round.accusedIds.length < limit
        ? [...round.accusedIds, action.playerId]
        : round.accusedIds;
    return { ...round, accusedIds };
  }
  if (action.type === 'submit-vote' && round.stage === 'vote') {
    if (!round.accusedIds.length) return round;
    const caughtIds = round.accusedIds.filter((id) => round.impostorIds.includes(id));
    return {
      ...round,
      stage: 'guess',
      caughtIds,
      crewWon: caughtIds.length === round.impostorIds.length,
    };
  }
  if (action.type === 'guess' && round.stage === 'guess') {
    const guess = action.word.trim();
    return {
      ...round,
      stage: 'result',
      guess: guess || null,
      points: scoreOddOneOut(round, session, guess),
      finished: true,
    };
  }
  return round;
}

/**
 * Odd One Out for Two: both partners see four words. Three belong to one
 * category and one is the stranger. Pick it together, one tap, no handoff.
 */
function applyOddOneOutTwo(
  round: OddOneOutTwoRound,
  action: RoundAction,
  session: Session,
): OddOneOutTwoRound {
  if (round.stage === 'result' || action.type !== 'pick-word') return round;
  const matched = action.index === round.oddIndex;
  const finishedRound: OddOneOutTwoRound = { ...round, pickedIndex: action.index, matched };
  return {
    ...finishedRound,
    stage: 'result',
    finished: true,
    points: scoreOddOneOutTwo(session, matched),
  };
}

function applySameQuestion(round: SameQuestionRound, action: RoundAction, session: Session): SameQuestionRound {
  if (round.stage === 'result') return round;
  if (action.type === 'reveal' && round.stage === 'secret') {
    return { ...round, secretVisible: true };
  }
  if (action.type === 'hide' && round.stage === 'secret') {
    const next = advanceSecret(round, session.players.length, session.settings.quickDeal, 'discuss');
    return { ...round, ...next };
  }
  if (action.type === 'next' && round.stage === 'handoff') {
    return { ...round, stage: 'secret', secretVisible: false };
  }
  if (action.type === 'next' && round.stage === 'discuss') {
    return { ...round, stage: 'vote' };
  }
  if (action.type === 'accuse' && round.stage === 'vote') {
    return { ...round, accusedId: action.playerId };
  }
  if (action.type === 'submit-vote' && round.stage === 'vote') {
    if (!round.accusedId) return round;
    const caught = round.accusedId === round.oddPlayerId;
    return {
      ...round,
      stage: 'result',
      caught,
      points: scoreSameQuestion(round, session, caught),
      finished: true,
    };
  }
  return round;
}

/**
 * Hot Seat: the sitter answers privately, then every other player
 * predicts that answer one hand-off at a time.
 */
function applyHotSeat(round: HotSeatRound, action: RoundAction, session: Session): HotSeatRound {
  if (round.stage === 'result') return round;
  if (action.type === 'next' && round.stage === 'handoff') {
    return { ...round, stage: 'answer' };
  }
  if (action.type !== 'pick-option') return round;

  if (round.stage === 'answer') {
    return { ...round, stage: 'predict', answerIndex: action.index, predictIndex: 0 };
  }
  if (round.stage !== 'predict') return round;

  const predictors = session.players.filter((player) => player.id !== round.sitterId);
  const predictor = predictors[round.predictIndex];
  if (!predictor) return round;

  const guesses = { ...round.guesses, [predictor.id]: action.index };
  const nextIndex = round.predictIndex + 1;
  if (nextIndex < predictors.length) {
    return { ...round, guesses, predictIndex: nextIndex };
  }

  const matchedIds = Object.entries(guesses)
    .filter(([, index]) => index === round.answerIndex)
    .map(([playerId]) => playerId);
  const finishedRound: HotSeatRound = { ...round, guesses, matchedIds };
  return {
    ...finishedRound,
    stage: 'result',
    finished: true,
    points: scoreHotSeat(finishedRound, session),
  };
}

/**
 * Team Clash: two teams share a word, each with one hidden impostor. Each
 * team says its clues, then accuses one player from the other team.
 */
function applyTeamClash(round: TeamClashRound, action: RoundAction, session: Session): TeamClashRound {
  if (round.stage === 'result') return round;
  if (action.type === 'reveal' && round.stage === 'secret') {
    return { ...round, secretVisible: true };
  }
  if (action.type === 'hide' && round.stage === 'secret') {
    const next = advanceSecret(round, session.players.length, session.settings.quickDeal, 'clues');
    return { ...round, ...next };
  }
  if (action.type === 'next' && round.stage === 'handoff') {
    return { ...round, stage: 'secret', secretVisible: false };
  }
  if (action.type === 'next' && round.stage === 'clues') {
    return { ...round, stage: 'vote', voteTeam: 'a' };
  }
  if (action.type === 'accuse' && round.stage === 'vote') {
    const target: TeamId = round.voteTeam === 'a' ? 'b' : 'a';
    if (!round.teams[target].includes(action.playerId)) return round;
    const current = round.accusations[round.voteTeam];
    return {
      ...round,
      accusations: { ...round.accusations, [round.voteTeam]: current === action.playerId ? null : action.playerId },
    };
  }
  if (action.type === 'submit-vote' && round.stage === 'vote') {
    const accused = round.accusations[round.voteTeam];
    if (!accused) return round;
    if (round.voteTeam === 'a') return { ...round, voteTeam: 'b' };
    const caughtIds = (['a', 'b'] as TeamId[])
      .map((team) => round.accusations[team])
      .filter((id): id is string => Boolean(id) && round.impostorIds.includes(id as string));
    const finishedRound: TeamClashRound = { ...round, caughtIds };
    return {
      ...finishedRound,
      stage: 'result',
      finished: true,
      points: scoreTeamClash(finishedRound, session),
    };
  }
  return round;
}

function applyWhoSaidSorry(
  round: WhoSaidSorryRound,
  action: RoundAction,
  session: Session,
): WhoSaidSorryRound {
  if (round.stage === 'result') return round;
  if (action.type !== 'pick') return round;
  const picker = session.players[round.pickerIndex];
  if (!picker || action.playerId === picker.id) return round;
  const picks = { ...round.picks, [picker.id]: action.playerId };
  if (round.pickerIndex < session.players.length - 1) {
    return { ...round, picks, pickerIndex: round.pickerIndex + 1 };
  }
  const [first, second] = session.players;
  const matched = picks[first.id] === second.id && picks[second.id] === first.id;
  return {
    ...round,
    picks,
    matched,
    stage: 'result',
    points: scoreWhoSaidSorry(session, matched),
    finished: true,
  };
}

function applyKnowMe(round: KnowMeRound, action: RoundAction, session: Session): KnowMeRound {
  if (round.stage === 'result' || action.type !== 'pick-option') return round;
  if (round.stage === 'answer') {
    return { ...round, stage: 'guess', answerIndex: action.index };
  }
  const matched = round.answerIndex === action.index;
  return {
    ...round,
    guessIndex: action.index,
    matched,
    stage: 'result',
    points: scoreKnowMe(session, matched),
    finished: true,
  };
}

function heatIndex(heat: Heat): number {
  return Math.max(0, HEAT_ORDER.indexOf(heat));
}

function applyDeeper(round: DeeperRound, action: RoundAction, session: Session): DeeperRound {
  if (round.stage === 'result') return round;
  const pack = requirePack(session);
  if (pack.kind !== 'cards') return round;
  const cards = new Map<string, CardItem>(pack.items.map((card) => [card.id, card]));

  if (action.type === 'next') {
    const nextIndex = round.cardIndex + 1;
    if (nextIndex >= round.cardIds.length) {
      return { ...round, stage: 'result', finished: true, endedByUser: false };
    }
    const card = cards.get(round.cardIds[nextIndex]);
    return { ...round, cardIndex: nextIndex, heat: card?.heat ?? round.heat };
  }
  if (action.type === 'escalate') {
    const target = HEAT_ORDER[Math.min(HEAT_ORDER.length - 1, heatIndex(round.heat) + 1)];
    const upcoming = round.cardIds.findIndex(
      (id, index) => index > round.cardIndex && cards.get(id)?.heat === target,
    );
    if (upcoming === -1) return { ...round, escalated: true };
    return { ...round, cardIndex: upcoming, heat: target, escalated: true };
  }
  if (action.type === 'end') {
    return { ...round, stage: 'result', finished: true, endedByUser: true };
  }
  return round;
}

function applyDareDice(
  round: Extract<Round, { mode: 'dare-dice' }>,
  action: RoundAction,
  session: Session,
): Extract<Round, { mode: 'dare-dice' }> {
  if (round.stage === 'result') return round;
  const pack = requirePack(session);
  if (pack.kind !== 'dares') return round;

  if (action.type === 'roll') {
    const rng = createSeededFromSession(session, round.roundNumber);
    const die = 1 + Math.floor(rng() * 6);
    const intensity = die <= 2 ? 1 : die <= 4 ? 2 : 3;
    const unused = pack.items.filter(
      (dare) => dare.intensity === intensity && !round.completed.includes(dare.id) && !round.skipped.includes(dare.id),
    );
    const pool: DareItem[] = unused.length ? unused : pack.items.filter((dare) => dare.intensity === intensity);
    const dare = pick(pool, rng);
    return { ...round, stage: 'dare', die, dareId: dare.id, sourceIds: [...round.sourceIds, dare.id] };
  }
  if (action.type === 'complete-dare' && round.dareId) {
    const roller = session.players[round.rollerIndex % session.players.length];
    return {
      ...round,
      stage: 'roll',
      completed: [...round.completed, round.dareId],
      points: { ...round.points, [roller.id]: (round.points[roller.id] ?? 0) + 1 },
      rollerIndex: round.rollerIndex + 1,
      die: null,
      dareId: null,
    };
  }
  if (action.type === 'skip-dare' && round.dareId && round.skipTokens > 0) {
    return {
      ...round,
      stage: 'roll',
      skipped: [...round.skipped, round.dareId],
      skipTokens: round.skipTokens - 1,
      rollerIndex: round.rollerIndex + 1,
      die: null,
      dareId: null,
    };
  }
  if (action.type === 'end') {
    return { ...round, stage: 'result', finished: true };
  }
  return round;
}

/** Deterministic per-round RNG so a re-render never re-rolls the dice. */
function createSeededFromSession(session: Session, salt: number): Rng {
  let state = (session.createdAt ^ (salt * 2654435761)) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
