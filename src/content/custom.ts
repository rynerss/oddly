import type { ContentPack, WordItem } from './types';

/** A legal custom pack needs at least this many words. */
export const MIN_CUSTOM_WORDS = 6;
export const MAX_CUSTOM_WORDS = 60;

/** Split a typed list on commas, new lines and semicolons. */
export function parseCustomWords(raw: string): string[] {
  const seen = new Set<string>();
  const words: string[] = [];
  for (const part of raw.split(/[,\n;]+/)) {
    const word = part.replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!word) continue;
    const key = word.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    words.push(word);
    if (words.length >= MAX_CUSTOM_WORDS) break;
  }
  return words;
}

export function customPackId(seed: number | string): string {
  return `custom-${String(seed).toLowerCase().replace(/[^a-z0-9]+/g, '')}`;
}

/**
 * Turn typed words into a normal Odd One Out pack. Every word shares one
 * category, so the impostor can still pick a decoy and the group can play
 * the same round right away.
 */
export function buildCustomPack(input: { id: string; title: string; words: string[] }): ContentPack {
  const words = input.words.slice(0, MAX_CUSTOM_WORDS);
  const items: WordItem[] = words.map((text, index) => ({
    id: `${input.id}-w${index + 1}`,
    text,
    category: 'Custom',
  }));
  return {
    schemaVersion: 1,
    id: input.id,
    title: input.title.trim().slice(0, 32) || 'Our pack',
    subtitle: 'Made by your group.',
    lanes: ['friends', 'gatherings'],
    mode: 'odd-one-out',
    kind: 'words',
    language: 'en',
    region: 'global',
    themes: ['custom'],
    difficulty: 'easy',
    familyFriendly: true,
    premium: false,
    version: '1.0.0',
    author: 'You',
    updated: '2026-12-18',
    items,
  };
}
