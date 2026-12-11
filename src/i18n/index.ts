import { en, type Dict, type TKey } from './en';
import { es } from './es';

export type Locale = 'en' | 'es';

export const LOCALES: { id: Locale; labelKey: TKey }[] = [
  { id: 'en', labelKey: 'settings.english' },
  { id: 'es', labelKey: 'settings.spanish' },
];

const DICTIONARIES: Record<Locale, Partial<Dict>> = { en, es };

export function translate(locale: Locale, key: TKey, vars?: Record<string, string | number>): string {
  const template = DICTIONARIES[locale]?.[key] ?? en[key];
  if (!template) return key;
  if (!vars) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (match, name: string) => {
    const value = vars[name];
    return value === undefined ? match : String(value);
  });
}

export function localePercentComplete(locale: Locale): number {
  const total = Object.keys(en).length;
  const done = Object.keys(DICTIONARIES[locale] ?? {}).length;
  return Math.round((done / total) * 100);
}

export type Translator = (key: TKey, vars?: Record<string, string | number>) => string;

export function makeTranslator(locale: Locale): Translator {
  return (key, vars) => translate(locale, key, vars);
}

export { en };
export type { TKey };
