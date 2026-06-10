'use client';

import { BadgeCheck, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { useArtists } from '@/lib/hooks/useArtists';
import { Skeleton } from '@/components/common/Skeleton';
import { MediaImage } from '@/components/common/MediaImage';

/** Directory of artist tiles linking through to each artist's profile. */
export function ArtistsView() {
  const t = useTranslations('artists');
  const tCommon = useTranslations('common');
  const { data, isLoading, isError } = useArtists();
  const artists = data?.data ?? [];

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
              <Skeleton className="h-40 w-full" />
            </li>
          ))}
        </ul>
      )}

      {!isLoading && !isError && artists.length === 0 && (
        <p className="text-sm text-text-secondary">{t('empty')}</p>
      )}

      {!isLoading && artists.length > 0 && (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {artists.map((artist) => (
            <li key={artist.id}>
              <Link
                href={`/artists/${artist.id}`}
                className="flex h-40 flex-col items-center justify-center gap-3 rounded-xl border border-border bg-bg-elevated p-4 text-center transition-colors hover:border-accent-gold"
              >
                <MediaImage
                  imageKey={artist.avatarKey}
                  alt={artist.stageName}
                  sizes="64px"
                  className="relative h-16 w-16 rounded-full bg-bg-secondary text-text-secondary"
                  fallback={<User className="h-7 w-7" aria-hidden />}
                />
                <span className="flex max-w-full items-center gap-1">
                  <span className="truncate text-sm font-medium text-text-primary">
                    {artist.stageName}
                  </span>
                  {artist.verified && (
                    <BadgeCheck
                      className="h-4 w-4 shrink-0 text-accent-gold"
                      aria-label={t('verified')}
                    />
                  )}
                </span>
                <span className="text-xs text-text-secondary">
                  {t('songCount', { count: artist._count.songs })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
