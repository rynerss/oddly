import type { HotSeatRound, OddOneOutRound, SameQuestionRound, Session, TeamClashRound } from './types';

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

/**
 * Hot Seat:
 * - Every predictor who lands the sitter's answer gets +1.
 * - If nobody lands it, the sitter gets +1 for being hard to read.
 */
export function scoreHotSeat(round: HotSeatRound, session: Session): Record<string, number> {
  const points: Record<string, number> = Object.fromEntries(session.players.map((player) => [player.id, 0]));
  for (const [playerId, index] of Object.entries(round.guesses)) {
    if (index === round.answerIndex) points[playerId] = 1;
  }
  if (round.matchedIds.length === 0 && Object.keys(round.guesses).length > 0) {
    points[round.sitterId] = 1;
  }
  return points;
}

/**
 * Team Clash:
 * - A team that accuses the other team's impostor: +1 to each of its own players.
 * - An impostor who is not accused: +2 for escaping.
 * Both sides can score in the same round.
 */
export function scoreTeamClash(round: TeamClashRound, session: Session): Record<string, number> {
  const points: Record<string, number> = Object.fromEntries(session.players.map((player) => [player.id, 0]));
  for (const team of ['a', 'b'] as const) {
    const accused = round.accusations[team];
    if (accused && round.caughtIds.includes(accused)) {
      for (const id of round.teams[team]) points[id] = 1;
      continue;
    }
    const other = team === 'a' ? 'b' : 'a';
    const impostor = round.impostorIds.find((id) => round.teams[other].includes(id));
    if (impostor) points[impostor] = 2;
  }
  return points;
}

/**
 * Odd One Out for Two: the pair scores a point each when they find the
 * stranger together. A miss scores nothing.
 */
export function scoreOddOneOutTwo(session: Session, matched: boolean): Record<string, number> {
  return Object.fromEntries(session.players.map((player) => [player.id, matched ? 1 : 0]));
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
