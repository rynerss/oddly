import type { ContentFilter, ContentPack, Lane, ModeId, PackItem } from './types';
import { itemPassesFilter } from './types';

import foodKitchenTable from './packs/food-kitchen-table.json';
import travelTales from './packs/travel-tales.json';
import sameQuestionStarter from './packs/same-question-starter.json';
import whoSaidSorryFirst from './packs/who-said-sorry-first.json';
import couplesKnowMe from './packs/couples-know-me.json';
import couplesDeeper from './packs/couples-deeper.json';
import dareDiceClassic from './packs/dare-dice-classic.json';
import hotSeatStarter from './packs/hot-seat-starter.json';
import naijaScreen from './packs/naija-screen.json';
import sameQuestionNaija from './packs/same-question-naija.json';
import knowMeNaija from './packs/know-me-naija.json';
import teamClashStarter from './packs/team-clash-starter.json';

/**
 * Every shipped pack, in store-display order. Adding a pack is one JSON file
 * plus one line here — no game code changes.
 */
export const PACKS: ContentPack[] = [
  foodKitchenTable,
  sameQuestionStarter,
  whoSaidSorryFirst,
  couplesKnowMe,
  couplesDeeper,
  travelTales,
  dareDiceClassic,
  hotSeatStarter,
  naijaScreen,
  sameQuestionNaija,
  knowMeNaija,
  teamClashStarter,
] as unknown as ContentPack[];

const PACKS_BY_ID = new Map(PACKS.map((pack) => [pack.id, pack]));

export function getPack(id: string): ContentPack | undefined {
  return PACKS_BY_ID.get(id);
}

export function packsForMode(mode: ModeId, lane?: Lane): ContentPack[] {
  return PACKS.filter((pack) => pack.mode === mode && (!lane || pack.lanes.includes(lane)));
}

/** A pack is playable when it still has at least one item after filtering. */
export function isPackPlayable(pack: ContentPack, filter: ContentFilter): boolean {
  return pack.items.some((item) => itemPassesFilter(item, pack, filter));
}

/**
 * The default pack for a mode. Free packs win so a free-tier host is never
 * pushed into a paywall just to start a round.
 */
export function defaultPackFor(mode: ModeId, filter: ContentFilter, lane?: Lane): ContentPack | undefined {
  const candidates = packsForMode(mode, lane).filter((pack) => isPackPlayable(pack, filter));
  return candidates.find((pack) => !pack.premium) ?? candidates[0];
}

export function filteredItems(pack: ContentPack, filter: ContentFilter): PackItem[] {
  return pack.items.filter((item) => itemPassesFilter(item, pack, filter));
}

export function packById(id: string | undefined, fallback: ContentPack): ContentPack {
  return (id && getPack(id)) || fallback;
}
