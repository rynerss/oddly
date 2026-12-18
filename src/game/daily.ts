import { PACKS } from '@/content';
import type { PromptItem } from '@/content/types';

import { dateKey } from './session';

export interface DailyQuestion {
  text: string;
  packId: string;
}

/** Stable index from a date string, so every phone shows the same question. */
export function dailyIndex(dayKey: string, length: number): number {
  let hash = 0;
  for (let index = 0; index < dayKey.length; index += 1) {
    hash = (hash * 31 + dayKey.charCodeAt(index)) % 2_147_483_647;
  }
  return length > 0 ? hash % length : 0;
}

/**
 * One question per calendar day, taken from the couples prompt packs.
 * No network call: the date alone picks the question.
 */
export function dailyQuestion(now: number | Date = Date.now()): DailyQuestion | null {
  const day = dateKey(typeof now === 'number' ? now : now.getTime());
  const pool: { text: string; packId: string }[] = [];
  for (const pack of PACKS) {
    if (pack.kind !== 'prompts') continue;
    for (const item of pack.items as PromptItem[]) {
      if (item.text?.trim()) pool.push({ text: item.text, packId: pack.id });
    }
  }
  if (!pool.length) return null;
  return pool[dailyIndex(day, pool.length)];
}
