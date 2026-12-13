/**
 * Content packs are data, not code. Adding a pack = adding one JSON file to
 * `src/content/packs` and listing it in `src/content/index.ts`.
 * See docs/CONTENT-PACKS.md for the authoring guide.
 */

export type Lane = 'couples' | 'friends' | 'gatherings';

export type ModeId =
  | 'odd-one-out'
  | 'same-question'
  | 'hot-seat'
  | 'team-clash'
  | 'who-said-sorry-first'
  | 'know-me'
  | 'odd-one-out-two'
  | 'deeper'
  | 'dare-dice';

export type Heat = 'sweet' | 'spicy' | 'deep';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type PackKind = 'words' | 'question-pairs' | 'prompts' | 'know-me' | 'hot-seat' | 'cards' | 'dares';

export interface WordItem {
  id: string;
  text: string;
  category: string;
  familyFriendly?: boolean;
}

export interface QuestionPairItem {
  id: string;
  same: string;
  odd: string;
  category: string;
  familyFriendly?: boolean;
}

export interface PromptItem {
  id: string;
  text: string;
  category?: string;
  heat?: Heat;
  familyFriendly?: boolean;
}

export interface KnowMeItem {
  id: string;
  text: string;
  options: [string, string, string];
  category?: string;
  heat?: Heat;
}

export interface CardItem {
  id: string;
  text: string;
  heat: Heat;
  followUp?: string;
  familyFriendly?: boolean;
}

export interface DareItem {
  id: string;
  text: string;
  intensity: 1 | 2 | 3;
  familyFriendly?: boolean;
}

export type PackItem = WordItem | QuestionPairItem | PromptItem | KnowMeItem | CardItem | DareItem;

interface PackMeta {
  /** Bump when the shape of items changes. Loader refuses unknown versions. */
  schemaVersion: 1;
  id: string;
  title: string;
  subtitle: string;
  lanes: Lane[];
  mode: ModeId;
  kind: PackKind;
  /** BCP-47-ish tag, e.g. "en", "es-MX". */
  language: string;
  /** "global" for non-regional content, otherwise a region key. */
  region: string;
  themes: string[];
  difficulty: Difficulty;
  heat?: Heat;
  /** Safe for gatherings / mixed company. Gatherings mode forces this. */
  familyFriendly: boolean;
  premium: boolean;
  version: string;
  author: string;
  updated: string;
}

export type WordsPack = PackMeta & { kind: 'words'; items: WordItem[] };
export type QuestionPairsPack = PackMeta & { kind: 'question-pairs'; items: QuestionPairItem[] };
export type PromptsPack = PackMeta & { kind: 'prompts'; items: PromptItem[] };
export type KnowMePack = PackMeta & { kind: 'know-me'; items: KnowMeItem[] };
export type HotSeatPack = PackMeta & { kind: 'hot-seat'; items: KnowMeItem[] };
export type CardsPack = PackMeta & { kind: 'cards'; items: CardItem[] };
export type DaresPack = PackMeta & { kind: 'dares'; items: DareItem[] };

export type ContentPack =
  | WordsPack
  | QuestionPairsPack
  | PromptsPack
  | KnowMePack
  | HotSeatPack
  | CardsPack
  | DaresPack;

export interface ContentFilter {
  familyFriendly: boolean;
  heat?: Heat;
}

const HEAT_ORDER: Heat[] = ['sweet', 'spicy', 'deep'];

export function isFamilyFriendly(item: PackItem, pack: ContentPack): boolean {
  if (!pack.familyFriendly) return false;
  return (item as { familyFriendly?: boolean }).familyFriendly !== false;
}

/** Heat tiers at or below the selected level, so "Spicy" still includes Sweet. */
export function heatRank(heat: Heat): number {
  return HEAT_ORDER.indexOf(heat);
}

export function itemPassesFilter(item: PackItem, pack: ContentPack, filter: ContentFilter): boolean {
  if (filter.familyFriendly && !isFamilyFriendly(item, pack)) return false;
  const itemHeat = (item as { heat?: Heat }).heat;
  if (filter.heat && itemHeat && heatRank(itemHeat) > heatRank(filter.heat)) return false;
  return true;
}
