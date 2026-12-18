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
import movieNight from './packs/movie-night.json';
import sameQuestionNaija from './packs/same-question-naija.json';
import knowMeNaija from './packs/know-me-naija.json';
import teamClashStarter from './packs/team-clash-starter.json';
import naijaLife from './packs/naija-life.json';
import fiestaPalabras from './packs/fiesta-palabras.json';
import twoOfUs from './packs/two-of-us.json';
import christmasParty from './packs/christmas-party.json';
import newYearParty from './packs/new-year-party.json';
import roadTrip from './packs/road-trip.json';
import weddingParty from './packs/wedding-party.json';
import babyShower from './packs/baby-shower.json';
import officeParty from './packs/office-party.json';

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
  movieNight,
  naijaLife,
  fiestaPalabras,
  sameQuestionNaija,
  knowMeNaija,
  teamClashStarter,
  twoOfUs,
  christmasParty,
  newYearParty,
  roadTrip,
  weddingParty,
  babyShower,
  officeParty,
] as unknown as ContentPack[];

let packsById = new Map(PACKS.map((pack) => [pack.id, pack]));

/**
 * Custom packs live beside the shipped packs so the store, setup and round
 * engine all find them with no code change. GameProvider calls this on load.
 */
export function registerCustomPacks(packs: ContentPack[]): void {
  for (const pack of packs) {
    const index = PACKS.findIndex((entry) => entry.id === pack.id);
    if (index >= 0) PACKS[index] = pack;
    else PACKS.unshift(pack);
  }
  packsById = new Map(PACKS.map((pack) => [pack.id, pack]));
}

export function unregisterCustomPack(id: string): void {
  const index = PACKS.findIndex((entry) => entry.id === id);
  if (index >= 0) PACKS.splice(index, 1);
  packsById = new Map(PACKS.map((pack) => [pack.id, pack]));
}

export function getPack(id: string): ContentPack | undefined {
  return packsById.get(id);
}

export function packsForMode(mode: ModeId, lane?: Lane): ContentPack[] {
  // Odd One Out for Two uses a pack whose four-word deal also fits the
  // friends and gatherings Odd One Out packs, so both are offered.
  const modes: ModeId[] = mode === 'odd-one-out-two' ? ['odd-one-out-two', 'odd-one-out'] : [mode];
  return PACKS.filter((pack) => modes.includes(pack.mode) && (!lane || pack.lanes.includes(lane)));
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
