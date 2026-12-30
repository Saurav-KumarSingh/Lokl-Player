import { en } from '@/config/locales/en';

type WidenStrings<T> = {
  [K in keyof T]: T[K] extends string ? string : WidenStrings<T[K]>;
};

export type AppStrings = WidenStrings<typeof en>;

export const LOCALES = {
  en,
} as const satisfies Record<string, AppStrings>;

export type LocaleCode = keyof typeof LOCALES;

export const DEFAULT_LOCALE: LocaleCode = 'en';

export function getStrings(locale: LocaleCode = DEFAULT_LOCALE): AppStrings {
  return LOCALES[locale] ?? LOCALES[DEFAULT_LOCALE];
}

export function formatString(
  template: string,
  params: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in params ? String(params[key]) : `{${key}}`
  );
}
