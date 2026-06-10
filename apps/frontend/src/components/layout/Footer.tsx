import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { NAV_ITEMS } from '@/components/layout/nav-items';
import { LocaleSwitcher } from '@/components/layout/LocaleSwitcher';

/**
 * Site footer: brand line, a column of links to the primary destinations (shared
 * with the nav so labels stay in sync), the locale switcher, and the copyright.
 */
export function Footer() {
  const t = useTranslations('footer');
  const tNav = useTranslations('nav');
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-border bg-bg-primary">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-6 py-12 sm:flex-row sm:justify-between">
        <div className="max-w-xs">
          <span className="font-[var(--font-display)] text-xl font-semibold text-text-primary">
            mezik
          </span>
          <p className="mt-3 text-sm leading-relaxed text-text-secondary">{t('tagline')}</p>
        </div>

        <nav aria-label={t('explore')}>
          <h2 className="mb-3 text-xs font-medium uppercase tracking-wide text-text-secondary">
            {t('explore')}
          </h2>
          <ul className="grid grid-cols-2 gap-x-10 gap-y-2">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-sm text-text-secondary transition-colors hover:text-text-primary"
                >
                  {tNav(item.key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex flex-col items-start gap-3">
          <h2 className="text-xs font-medium uppercase tracking-wide text-text-secondary">
            {t('language')}
          </h2>
          <LocaleSwitcher />
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-6 text-xs text-text-secondary sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} mezik. {t('rights')}
          </p>
          <nav className="flex items-center gap-6" aria-label={t('legalLinks')}>
            <Link href="/legal/terms" className="transition-colors hover:text-text-primary">
              {t('terms')}
            </Link>
            <Link href="/legal/privacy" className="transition-colors hover:text-text-primary">
              {t('privacy')}
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
