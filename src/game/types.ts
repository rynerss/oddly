import type { Heat, Lane, ModeId } from '@/content/types';

export type { Heat, Lane, ModeId };

export interface Player {
  id: string;
  name: string;
  /** Index into src/ui/avatar.ts AVATARS. */
  avatar: number;
  score: number;
}

export interface GameSettings {
  packId: string;
  /** Odd One Out: 1–3 impostors (clamped to player count). */
  impostors: number;
  /** Impostor only sees the category, never the word. */
  blindImpostor: boolean;
  /** Discussion timer in seconds, 0 = off. */
  timerSeconds: number;
  /** Gatherings forces this on. */
  familyFriendly: boolean;
  /** Couples content heat. */
  heat: Heat;
  /** Skip handoff screens between players in large groups. */
  quickDeal: boolean;
  /** Short game: 60-second timer and no hand-off screens. */
  quickGame: boolean;
  skipTokens: number;
}

export interface Session {
  id: string;
  lane: Lane;
  mode: ModeId;
  players: Player[];
  settings: GameSettings;
  roundNumber: number;
  /** Item ids already used this game night, so packs do not repeat. */
  usedItemIds: string[];
  createdAt: number;
  /** Deterministic deal seed for challenge games, so every phone deals the same round. */
  seed?: number;
}

export interface RoundBase {
  id: string;
  mode: ModeId;
  packId: string;
  roundNumber: number;
  points: Record<string, number>;
  finished: boolean;
  /** Content items used by this round, so a game night avoids repeats. */
  sourceIds: string[];
}

export type OddOneOutStage = 'handoff' | 'secret' | 'clues' | 'vote' | 'guess' | 'result';

export interface OddOneOutRound extends RoundBase {
  mode: 'odd-one-out';
  stage: OddOneOutStage;
  word: string;
  /** What a sighted impostor is shown instead of the real word. */
  decoyWord: string;
  category: string;
  impostorIds: string[];
  revealIndex: number;
  secretVisible: boolean;
  /** vote target ids, set by the group. */
  accusedIds: string[];
  /** Optional clue words logged for the share card. */
  clues: Record<string, string>;
  guesserId: string;
  guess: string | null;
  caughtIds: string[];
  crewWon: boolean;
  /** Word + three decoys, so the impostor can guess with one tap. */
  guessOptions: string[];
}

export type OddOneOutTwoStage = 'pick' | 'result';

export interface OddOneOutTwoRound extends RoundBase {
  mode: 'odd-one-out-two';
  stage: OddOneOutTwoStage;
  /** Four words: three share a category, one does not. */
  words: string[];
  /** Index of the stranger in `words`. */
  oddIndex: number;
  pickedIndex: number | null;
  matched: boolean;
  category: string;
}

export type SameQuestionStage = 'handoff' | 'secret' | 'discuss' | 'vote' | 'result';

export interface SameQuestionRound extends RoundBase {
  mode: 'same-question';
  stage: SameQuestionStage;
  samePrompt: string;
  oddPrompt: string;
  category: string;
  oddPlayerId: string;
  revealIndex: number;
  secretVisible: boolean;
  accusedId: string | null;
  caught: boolean;
}

export type HotSeatStage = 'handoff' | 'answer' | 'predict' | 'result';

export interface HotSeatRound extends RoundBase {
  mode: 'hot-seat';
  stage: HotSeatStage;
  question: string;
  options: string[];
  /** Player in the hot seat this round. */
  sitterId: string;
  answerIndex: number | null;
  /** Predictor id -> option index. */
  guesses: Record<string, number>;
  /** Index into the predictors (everyone except the sitter). */
  predictIndex: number;
  /** Predictors who picked the sitter's answer. */
  matchedIds: string[];
}

export type TeamId = 'a' | 'b';

export type TeamClashStage = 'handoff' | 'secret' | 'clues' | 'vote' | 'result';

export interface TeamClashRound extends RoundBase {
  mode: 'team-clash';
  stage: TeamClashStage;
  /** Both teams get the same word. */
  word: string;
  category: string;
  /** Player ids per team, in seat order. */
  teams: Record<TeamId, string[]>;
  /** One impostor in each team. */
  impostorIds: string[];
  revealIndex: number;
  secretVisible: boolean;
  /** Team whose turn it is to accuse the other team. */
  voteTeam: TeamId;
  /** Team id -> the player that team accused. */
  accusations: Record<TeamId, string | null>;
  /** Accused players that really were impostors. */
  caughtIds: string[];
}

export type WhoSaidStage = 'pick' | 'result';

export interface WhoSaidSorryRound extends RoundBase {
  mode: 'who-said-sorry-first';
  stage: WhoSaidStage;
  prompt: string;
  picks: Record<string, string>;
  pickerIndex: number;
  matched: boolean;
}

export type KnowMeStage = 'answer' | 'guess' | 'result';

export interface KnowMeRound extends RoundBase {
  mode: 'know-me';
  stage: KnowMeStage;
  question: string;
  options: string[];
  actorId: string;
  answerIndex: number | null;
  guessIndex: number | null;
  matched: boolean;
}

export interface DeeperRound extends RoundBase {
  mode: 'deeper';
  stage: 'card' | 'result';
  heat: Heat;
  cardIds: string[];
  cardIndex: number;
  escalated: boolean;
  endedByUser: boolean;
}

export interface DareDiceRound extends RoundBase {
  mode: 'dare-dice';
  stage: 'roll' | 'dare' | 'result';
  rollerIndex: number;
  die: number | null;
  dareId: string | null;
  completed: string[];
  skipped: string[];
  skipTokens: number;
}

export type Round =
  | OddOneOutRound
  | OddOneOutTwoRound
  | SameQuestionRound
  | HotSeatRound
  | TeamClashRound
  | WhoSaidSorryRound
  | KnowMeRound
  | DeeperRound
  | DareDiceRound;

export type RoundAction =
  | { type: 'reveal' }
  | { type: 'hide' }
  | { type: 'start-clues' }
  | { type: 'accuse'; playerId: string }
  | { type: 'submit-vote' }
  | { type: 'guess'; word: string }
  | { type: 'pick'; playerId: string }
  | { type: 'pick-option'; index: number }
  | { type: 'pick-word'; index: number }
  | { type: 'set-clue'; playerId: string; clue: string }
  | { type: 'next' }
  | { type: 'escalate' }
  | { type: 'end' }
  | { type: 'roll' }
  | { type: 'complete-dare' }
  | { type: 'skip-dare' };
