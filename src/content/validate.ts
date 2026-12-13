import type { ContentPack, Heat, PackItem } from './types';

const HEATS: Heat[] = ['sweet', 'spicy', 'deep'];
const MODES_FOR_KIND: Record<ContentPack['kind'], string[]> = {
  words: ['odd-one-out', 'odd-one-out-two', 'team-clash'],
  'question-pairs': ['same-question'],
  prompts: ['who-said-sorry-first'],
  'know-me': ['know-me'],
  'hot-seat': ['hot-seat'],
  cards: ['deeper'],
  dares: ['dare-dice'],
};

/**
 * Structural + editorial checks for a content pack. Run in tests, and by the
 * store screen before a pack is offered, so a typo in JSON can never ship a
 * broken round.
 */
export function validatePack(pack: ContentPack): string[] {
  const issues: string[] = [];
  const fail = (message: string) => issues.push(`${pack.id ?? 'unknown'}: ${message}`);

  if (pack.schemaVersion !== 1) fail(`unsupported schemaVersion ${String(pack.schemaVersion)}`);
  if (!/^[a-z0-9][a-z0-9-]{2,63}$/.test(pack.id)) fail('id must be lowercase kebab-case');
  if (!pack.title.trim()) fail('missing title');
  if (!pack.lanes.length) fail('missing lanes');
  if (!MODES_FOR_KIND[pack.kind].includes(pack.mode)) fail(`mode ${pack.mode} does not fit kind ${pack.kind}`);
  if (!pack.language) fail('missing language tag');
  if (!pack.region) fail('missing region');
  if (pack.heat && !HEATS.includes(pack.heat)) fail(`bad heat ${pack.heat}`);
  if (pack.lanes.includes('gatherings') && !pack.familyFriendly) {
    fail('gatherings packs must be family friendly');
  }
  if (pack.items.length < 30) fail(`needs at least 30 items, has ${pack.items.length}`);

  const seen = new Set<string>();
  for (const item of pack.items) {
    if (!item.id || seen.has(item.id)) fail(`duplicate or missing item id ${item.id ?? ''}`);
    seen.add(item.id);
    if (!itemPassesStructuralCheck(pack, item)) {
      fail(`item ${item.id} is missing required fields for ${pack.kind}`);
    }
    if (pack.familyFriendly && (item as { familyFriendly?: boolean }).familyFriendly === false) {
      fail(`item ${item.id} is filtered out of a family friendly pack`);
    }
  }
  return issues;
}

function itemPassesStructuralCheck(pack: ContentPack, item: PackItem): boolean {
  switch (pack.kind) {
    case 'words': {
      const word = item as { text?: string; category?: string };
      return Boolean(word.text?.trim() && word.category?.trim());
    }
    case 'question-pairs': {
      const pair = item as { same?: string; odd?: string; category?: string };
      return Boolean(pair.same?.trim() && pair.odd?.trim() && pair.category?.trim());
    }
    case 'prompts': {
      const prompt = item as { text?: string };
      return Boolean(prompt.text?.trim());
    }
    case 'know-me':
    case 'hot-seat': {
      const know = item as { text?: string; options?: string[] };
      return Boolean(know.text?.trim() && know.options?.length === 3 && know.options.every((o) => o.trim()));
    }
    case 'cards': {
      const card = item as { text?: string; heat?: string };
      return Boolean(card.text?.trim() && card.heat && HEATS.includes(card.heat as Heat));
    }
    case 'dares': {
      const dare = item as { text?: string; intensity?: number };
      return Boolean(dare.text?.trim() && [1, 2, 3].includes(dare.intensity ?? 0));
    }
    default:
      return false;
  }
}
