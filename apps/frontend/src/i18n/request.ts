import { getRequestConfig } from 'next-intl/server';
import type { AbstractIntlMessages } from 'next-intl';
import { routing, isLocale } from './routing';

/**
 * Per-request i18n configuration consumed by the next-intl plugin. Resolves the
 * requested locale (falling back to the default for unknown segments) and lazily
 * loads its message bundle. Locales that are advertised as supported but not yet
 * translated fall back to the default locale's messages, so every locale route
 * renders while translations are still being rolled out.
 */
export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = isLocale(requested) ? requested : routing.defaultLocale;

  let messages: AbstractIntlMessages;
  try {
    messages = (await import(`./messages/${locale}.json`)).default;
  } catch {
    messages = (await import(`./messages/${routing.defaultLocale}.json`)).default;
  }

  return { locale, messages };
});
