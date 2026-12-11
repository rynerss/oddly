import type { Lane, ModeId } from './types';

export interface LaneMeta {
  id: Lane;
  minPlayers: number;
  maxPlayers: number;
  defaultPlayers: number;
  /** Which visual theme the lane uses. */
  theme: 'party' | 'night';
  /** Gatherings is always family friendly. */
  forcedFamilyFriendly: boolean;
}

export const LANES: LaneMeta[] = [
  { id: 'couples', minPlayers: 2, maxPlayers: 2, defaultPlayers: 2, theme: 'night', forcedFamilyFriendly: false },
  { id: 'friends', minPlayers: 3, maxPlayers: 8, defaultPlayers: 4, theme: 'party', forcedFamilyFriendly: false },
  { id: 'gatherings', minPlayers: 4, maxPlayers: 20, defaultPlayers: 8, theme: 'party', forcedFamilyFriendly: true },
];

export interface ModeMeta {
  id: ModeId;
  lanes: Lane[];
  free: boolean;
  minPlayers: number;
  maxPlayers: number;
  /** Coming-soon modes are visible but cannot start a round in this build. */
  available: boolean;
  /** Extra rounds needed for a complete turn, shown on the rules card. */
  roundsToWin: number;
}

export const MODES: ModeMeta[] = [
  { id: 'odd-one-out', lanes: ['friends', 'gatherings'], free: true, minPlayers: 3, maxPlayers: 20, available: true, roundsToWin: 3 },
  { id: 'same-question', lanes: ['friends', 'gatherings'], free: true, minPlayers: 3, maxPlayers: 12, available: true, roundsToWin: 3 },
  { id: 'hot-seat', lanes: ['friends', 'gatherings'], free: true, minPlayers: 4, maxPlayers: 12, available: false, roundsToWin: 1 },
  { id: 'team-clash', lanes: ['gatherings'], free: true, minPlayers: 6, maxPlayers: 20, available: false, roundsToWin: 3 },
  { id: 'who-said-sorry-first', lanes: ['couples'], free: true, minPlayers: 2, maxPlayers: 2, available: true, roundsToWin: 8 },
  { id: 'know-me', lanes: ['couples'], free: true, minPlayers: 2, maxPlayers: 2, available: true, roundsToWin: 6 },
  { id: 'odd-one-out-two', lanes: ['couples'], free: true, minPlayers: 2, maxPlayers: 2, available: false, roundsToWin: 3 },
  { id: 'deeper', lanes: ['couples'], free: true, minPlayers: 2, maxPlayers: 2, available: true, roundsToWin: 1 },
  { id: 'dare-dice', lanes: ['couples'], free: true, minPlayers: 2, maxPlayers: 2, available: true, roundsToWin: 1 },
];

export const MODE_MAP: Record<ModeId, ModeMeta> = Object.fromEntries(
  MODES.map((mode) => [mode.id, mode]),
) as Record<ModeId, ModeMeta>;

export function modesForLane(lane: Lane): ModeMeta[] {
  return MODES.filter((mode) => mode.lanes.includes(lane));
}

export function isFreeMode(mode: ModeId): boolean {
  return MODE_MAP[mode]?.free ?? false;
}

export function laneMeta(lane: Lane): LaneMeta {
  return LANES.find((entry) => entry.id === lane) ?? LANES[1];
}
