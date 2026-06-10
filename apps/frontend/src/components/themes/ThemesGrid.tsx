'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { useThemes } from '@/lib/hooks/useThemes';
import { Skeleton } from '@/components/common/Skeleton';

/** Grid of theme (mood/collection) tiles linking through to each theme's songs. */
export function ThemesGrid() {
  const t = useTranslations('themes');
  const tCommon = useTranslations('common');
  const { data, isLoading, isError } = useThemes();

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <h1 className="mb-2 font-[var(--font-display)] text-3xl font-semibold text-text-primary">
        {t('title')}
      </h1>
      <p className="mb-8 text-sm text-text-secondary">{t('subtitle')}</p>

      {isError && (
        <p className="text-sm text-error" role="alert">
          {tCommon('error')}
        </p>
      )}

      {isLoading && (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" aria-busy="true">
          {Array.from({ length: 8 }).map((_, i) => (
            <li key={i}>
              <Skeleton className="h-28 w-full" />
            </li>
          ))}
        </ul>
      )}

      {!isLoading && !isError && (data?.length ?? 0) === 0 && (
        <p className="text-sm text-text-secondary">{t('empty')}</p>
      )}

      {!isLoading && data && data.length > 0 && (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {data.map((theme) => (
            <li key={theme.id}>
              <Link
                href={`/themes/${theme.id}`}
                className="flex h-28 flex-col justify-between rounded-xl border border-border bg-bg-elevated p-4 transition-colors hover:border-accent-gold"
              >
                <span className="text-3xl" aria-hidden>
                  {theme.emoji ?? '🎵'}
                </span>
                <span className="truncate text-sm font-medium text-text-primary">
                  {theme.name}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
