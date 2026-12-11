import type { ModeId, Round, Session } from './types';

/** Deterministic fixtures for unit tests — no content packs involved. */
export function makeSession(overrides: { playerCount?: number } & Partial<Session> = {}): Session {
  const count = overrides.playerCount ?? 4;
  const players = Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Player ${i + 1}`,
    avatar: i,
    score: 0,
  }));
  const { playerCount: _ignored, ...rest } = overrides;
  return {
    id: 'test-session',
    lane: 'friends',
    mode: 'odd-one-out',
    players,
    settings: {
      packId: 'test-pack',
      impostors: 1,
      blindImpostor: false,
      timerSeconds: 0,
      familyFriendly: false,
      heat: 'sweet',
      quickDeal: true,
      skipTokens: 3,
    },
    roundNumber: 0,
    usedItemIds: [],
    createdAt: 1000,
    ...rest,
  } as Session;
}

export function makeRound<M extends ModeId>(
  mode: M,
  session: Session,
  overrides: Record<string, unknown> = {},
): Extract<Round, { mode: M }> {
  const base = {
    id: 'test-round',
    mode,
    packId: 'test-pack',
    roundNumber: 1,
    points: Object.fromEntries(session.players.map((p) => [p.id, 0])),
    finished: false,
    sourceIds: [],
  };
  switch (mode) {
    case 'odd-one-out':
      return {
        ...base,
        stage: 'secret',
        word: 'Pizza',
        decoyWord: 'Burger',
        category: 'Food',
        impostorIds: ['p2'],
        revealIndex: 0,
        secretVisible: false,
        accusedIds: [],
        clues: {},
        guesserId: 'p2',
        guess: null,
        caughtIds: [],
        crewWon: false,
        guessOptions: ['Pizza', 'Burger', 'Pasta', 'Salad'],
        ...overrides,
      } as unknown as Extract<Round, { mode: M }>;
    case 'same-question':
      return {
        ...base,
        stage: 'secret',
        samePrompt: 'Same prompt',
        oddPrompt: 'Odd prompt',
        category: 'General',
        oddPlayerId: 'p2',
        revealIndex: 0,
        secretVisible: false,
        accusedId: null,
        caught: false,
        ...overrides,
      } as unknown as Extract<Round, { mode: M }>;
    case 'who-said-sorry-first':
      return {
        ...base,
        stage: 'pick',
        prompt: 'Who is more likely?',
        picks: {},
        pickerIndex: 0,
        matched: false,
        ...overrides,
      } as unknown as Extract<Round, { mode: M }>;
    case 'know-me':
      return {
        ...base,
        stage: 'answer',
        question: 'Pick one',
        options: ['A', 'B', 'C'],
        actorId: 'p1',
        answerIndex: null,
        guessIndex: null,
        matched: false,
        ...overrides,
      } as unknown as Extract<Round, { mode: M }>;
    case 'deeper':
      return {
        ...base,
        stage: 'card',
        heat: 'sweet',
        cardIds: ['c1'],
        cardIndex: 0,
        escalated: false,
        endedByUser: false,
        ...overrides,
      } as unknown as Extract<Round, { mode: M }>;
    case 'dare-dice':
      return {
        ...base,
        stage: 'roll',
        rollerIndex: 0,
        die: null,
        dareId: null,
        completed: [],
        skipped: [],
        skipTokens: 3,
        ...overrides,
      } as unknown as Extract<Round, { mode: M }>;
    default:
      throw new Error(`Unsupported fixture mode ${String(mode)}`);
  }
}
