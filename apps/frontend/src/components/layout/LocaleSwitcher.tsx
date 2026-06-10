'use client';

import { useTransition } from 'react';
import { Globe } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';

/** Endonyms (each language's own name), so the menu reads natively in every locale. */
const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English',
  fr: 'Français',
  es: 'Español',
  pt: 'Português',
  de: 'Deutsch',
  ar: 'العربية',
  zh: '中文',
  ja: '日本語',
  ru: 'Русский',
  it: 'Italiano',
  nl: 'Nederlands',
  ko: '한국어',
};

/**
 * Switches the active locale while staying on the current route. next-intl's
 * router re-resolves the path under the chosen prefix; the transition keeps the
 * control responsive (and disabled) during the navigation.
 */
export function LocaleSwitcher() {
  const t = useTranslations('footer');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <label className="relative inline-flex items-center gap-2 text-sm text-text-secondary">
      <Globe className="h-4 w-4" aria-hidden />
      <span className="sr-only">{t('language')}</span>
      <select
        value={locale}
        disabled={isPending}
        onChange={(e) => {
          const next = e.target.value as Locale;
          startTransition(() => router.replace(pathname, { locale: next }));
        }}
        className="cursor-pointer rounded-md bg-transparent py-1 pr-1 text-text-secondary transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold disabled:opacity-50"
      >
        {routing.locales.map((l) => (
          <option key={l} value={l} className="bg-bg-elevated text-text-primary">
            {LOCALE_NAMES[l]}
          </option>
        ))}
      </select>
    </label>
  );
}
