import { en, type Dictionary } from "./en";

const dictionaries = { en } as const;
export type Language = keyof typeof dictionaries;

export const LANGUAGE: Language = "en";

type Paths<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${Paths<T[K]>}`;
}[keyof T & string];

export type TranslationKey = Paths<Dictionary>;

export function t(key: TranslationKey, params?: Record<string, string | number>): string {
  const value = key
    .split(".")
    .reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], dictionaries[LANGUAGE]);

  const text = typeof value === "string" ? value : key;
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? `{${name}}`));
}