import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { setRequestLocale, getMessages } from 'next-intl/server';
import { routing, isLocale, RTL_LOCALES } from '@/i18n/routing';
import { Providers } from '@/app/providers';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { PlayerProvider } from '@/components/player/PlayerProvider';
import '@/app/globals.css';

/*
 * Typography (CLAUDE.md §5.2) is driven by the `--font-display` / `--font-body`
 * CSS variables defined in globals.css, which currently resolve to premium
 * serif / sans-serif fallback stacks. To self-host the branded fonts, re-enable
 * `next/font` here in a network-enabled build environment, e.g.:
 *
 *   import { Playfair_Display, Manrope } from 'next/font/google';
 *   const displayFont = Playfair_Display({ subsets: ['latin'], variable: '--font-display' });
 *   const bodyFont = Manrope({ subsets: ['latin'], variable: '--font-body' });
 *
 * then add `${displayFont.variable} ${bodyFont.variable}` to the <html> className.
 */

export const metadata: Metadata = {
  title: { default: 'mezik', template: '%s · mezik' },
  description: 'Premium global music streaming, in its highest fidelity.',
};

// Pre-render every supported locale at build time.
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }

  // Opt this layout into static rendering for the resolved locale.
  setRequestLocale(locale);

  // Forward the resolved message bundle to Client Components; without this the
  // client provider has no messages and every client-side `useTranslations`
  // call falls back to the raw key.
  const messages = await getMessages();

  const dir = RTL_LOCALES.has(locale) ? 'rtl' : 'ltr';

  return (
    <html lang={locale} dir={dir}>
      <body className="font-[var(--font-body)] antialiased">
        <NextIntlClientProvider messages={messages}>
          <Providers>
            <Navbar />
            {/* Bottom padding leaves room for the fixed player bar. */}
            <div className="pb-20">
              {children}
              <Footer />
            </div>
            <PlayerProvider />
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
