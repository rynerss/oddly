import type { OddOneOutRound, SameQuestionRound, Session } from './types';

export function normalizeWord(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Odd One Out:
 * - Crew catches every impostor: +1 to each crew member.
 * - Impostors who survive the vote: +2 each.
 * - The impostor who guesses the shared word: +2 bonus (even if caught).
 */
export function scoreOddOneOut(
  round: OddOneOutRound,
  session: Session,
  guess: string,
): Record<string, number> {
  const points: Record<string, number> = Object.fromEntries(session.players.map((player) => [player.id, 0]));
  if (round.crewWon) {
    for (const player of session.players) {
      if (!round.impostorIds.includes(player.id)) points[player.id] = (points[player.id] ?? 0) + 1;
    }
  } else {
    for (const id of round.impostorIds) {
      if (!round.caughtIds.includes(id)) points[id] = (points[id] ?? 0) + 2;
    }
  }
  const correct = Boolean(guess) && normalizeWord(guess) === normalizeWord(round.word);
  if (correct) points[round.guesserId] = (points[round.guesserId] ?? 0) + 2;
  return points;
}

/** Same Question: crew +1 each when they spot the odd answer, otherwise the odd player takes +2. */
export function scoreSameQuestion(
  round: SameQuestionRound,
  session: Session,
  caught: boolean,
): Record<string, number> {
  const points: Record<string, number> = Object.fromEntries(session.players.map((player) => [player.id, 0]));
  if (caught) {
    for (const player of session.players) {
      if (player.id !== round.oddPlayerId) points[player.id] = 1;
    }
  } else {
    points[round.oddPlayerId] = 2;
  }
  return points;
}

/** Couples: a shared read of each other is worth a point each. */
export function scoreWhoSaidSorry(session: Session, matched: boolean): Record<string, number> {
  return Object.fromEntries(session.players.map((player) => [player.id, matched ? 1 : 0]));
}

/** Couples: guessing your partner's answer exactly is worth a point each. */
export function scoreKnowMe(session: Session, matched: boolean): Record<string, number> {
  return Object.fromEntries(session.players.map((player) => [player.id, matched ? 1 : 0]));
}

export function totalScores(points: Record<string, number>): number {
  return Object.values(points).reduce((sum, value) => sum + value, 0);
}

export function leaderIds(session: Session): string[] {
  const best = Math.max(...session.players.map((player) => player.score));
  return session.players.filter((player) => player.score === best).map((player) => player.id);
}
