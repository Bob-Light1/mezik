import { defineRouting } from 'next-intl/routing';

/**
 * Single source of truth for the supported locales and the URL-prefix strategy.
 * The locale segment is always present in the path (`/en/...`, `/fr/...`) per
 * CLAUDE.md §11; `en` is the default and the negotiation fallback.
 */
export const routing = defineRouting({
  locales: ['en', 'fr', 'es', 'pt', 'de', 'ar', 'zh', 'ja', 'ru', 'it', 'nl', 'ko'],
  defaultLocale: 'en',
  localePrefix: 'always',
});

export type Locale = (typeof routing.locales)[number];

/** Type guard narrowing an arbitrary string to a supported locale. */
export function isLocale(value: string | undefined): value is Locale {
  return value !== undefined && (routing.locales as readonly string[]).includes(value);
}

/** Locales that must render in right-to-left writing direction. */
export const RTL_LOCALES: ReadonlySet<Locale> = new Set<Locale>(['ar']);
