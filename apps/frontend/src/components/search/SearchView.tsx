'use client';

import { useState } from 'react';
import { Search as SearchIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Input } from '@/components/ui/input';
import { SongList } from '@/components/songs/SongList';
import { useSearch, useDebouncedValue } from '@/lib/hooks/useSearch';

/**
 * Federated search surface. The text input drives a debounced query across
 * songs, artists, albums and themes; songs reuse the player-wired {@link SongList}
 * while the other buckets render as simple linked lists.
 */
export function SearchView() {
  const t = useTranslations('search');
  const [term, setTerm] = useState('');
  const debounced = useDebouncedValue(term);
  const { data, isLoading, isError, isFetching } = useSearch(debounced);

  const hasQuery = debounced.trim().length > 0;
  const songs = data?.songs?.data ?? [];
  const artists = data?.artists?.data ?? [];
  const albums = data?.albums?.data ?? [];
  const themes = data?.themes?.data ?? [];

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <h1 className="mb-6 font-[var(--font-display)] text-3xl font-semibold text-text-primary">
        {t('title')}
      </h1>

      <div className="relative mb-8">
        <SearchIcon
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary"
          aria-hidden
        />
        <Input
          type="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder={t('placeholder')}
          aria-label={t('placeholder')}
          className="pl-10"
          autoFocus
        />
      </div>

      {!hasQuery && <p className="text-sm text-text-secondary">{t('prompt')}</p>}

      {hasQuery && (
        <div className="flex flex-col gap-10">
          <section>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-text-secondary">
              {t('songs')}
            </h2>
            <SongList
              songs={songs}
              isLoading={isLoading || (isFetching && songs.length === 0)}
              isError={isError}
              emptyMessage={t('noResults')}
            />
          </section>

          {artists.length > 0 && (
            <section>
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-text-secondary">
                {t('artists')}
              </h2>
              <ul className="flex flex-col gap-1">
                {artists.map((artist) => (
                  <li key={artist.id}>
                    <Link
                      href={`/artists/${artist.id}`}
                      className="block rounded-lg px-3 py-2 text-sm text-text-primary transition-colors hover:bg-bg-elevated"
                    >
                      {artist.stageName}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {albums.length > 0 && (
            <section>
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-text-secondary">
                {t('albums')}
              </h2>
              <ul className="flex flex-col gap-1">
                {albums.map((album) => (
                  <li
                    key={album.id}
                    className="rounded-lg px-3 py-2 text-sm text-text-primary"
                  >
                    {album.title}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {themes.length > 0 && (
            <section>
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-text-secondary">
                {t('themes')}
              </h2>
              <ul className="flex flex-wrap gap-2">
                {themes.map((theme) => (
                  <li key={theme.id}>
                    <Link
                      href={`/themes/${theme.id}`}
                      className="rounded-full border border-border px-3 py-1 text-sm text-text-primary transition-colors hover:border-accent-gold"
                    >
                      {theme.emoji ? `${theme.emoji} ` : ''}
                      {theme.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
