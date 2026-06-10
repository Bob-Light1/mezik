'use client';

import { BadgeCheck, Heart, User, Disc3 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { buttonVariants } from '@/components/ui/button';
import { SongList } from '@/components/songs/SongList';
import { MediaImage } from '@/components/common/MediaImage';
import { useArtist, useArtistSongs } from '@/lib/hooks/useArtists';

interface ArtistDetailViewProps {
  artistId: string;
}

/**
 * An artist's profile: identity header (avatar placeholder, verified badge, bio,
 * song count), a donate call-to-action, optional album strip, and the paginated
 * catalogue of their songs wired to the global player.
 */
export function ArtistDetailView({ artistId }: ArtistDetailViewProps) {
  const t = useTranslations('artists');
  const artist = useArtist(artistId);
  const songs = useArtistSongs(artistId);

  const albums = artist.data?.albums ?? [];
  const songCount = artist.data?._count.songs;

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Link href="/artists" className="text-sm text-text-secondary hover:text-text-primary">
        ← {t('backToArtists')}
      </Link>

      <header className="mb-10 mt-4 flex flex-col gap-5 sm:flex-row sm:items-center">
        <MediaImage
          imageKey={artist.data?.avatarKey}
          alt={artist.data?.stageName ?? ''}
          sizes="96px"
          className="relative h-24 w-24 shrink-0 rounded-full bg-bg-secondary text-text-secondary"
          fallback={<User className="h-10 w-10" aria-hidden />}
        />

        <div className="min-w-0 flex-1">
          <h1 className="flex items-center gap-2 font-[var(--font-display)] text-3xl font-semibold text-text-primary">
            <span className="truncate">{artist.data?.stageName ?? '…'}</span>
            {artist.data?.verified && (
              <BadgeCheck className="h-6 w-6 shrink-0 text-accent-gold" aria-label={t('verified')} />
            )}
          </h1>

          {typeof songCount === 'number' && (
            <p className="mt-1 text-sm text-text-secondary">{t('songCount', { count: songCount })}</p>
          )}

          {artist.data?.bio && (
            <p className="mt-3 max-w-prose text-sm leading-relaxed text-text-secondary">
              {artist.data.bio}
            </p>
          )}
        </div>

        <Link
          href={`/donate/${artistId}`}
          className={buttonVariants({ variant: 'primary', size: 'md', className: 'shrink-0' })}
        >
          <Heart className="h-4 w-4" aria-hidden />
          {t('donate')}
        </Link>
      </header>

      {albums.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-text-secondary">
            {t('albums')}
          </h2>
          <ul className="flex flex-col gap-1">
            {albums.map((album) => (
              <li
                key={album.id}
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-text-primary"
              >
                <MediaImage
                  imageKey={album.coverKey}
                  alt={album.title}
                  sizes="40px"
                  className="relative h-10 w-10 shrink-0 rounded-md bg-bg-secondary text-text-secondary"
                  fallback={<Disc3 className="h-4 w-4" aria-hidden />}
                />
                <span className="truncate">{album.title}</span>
                {album.releaseYear && (
                  <span className="ml-auto shrink-0 text-xs tabular-nums text-text-secondary">
                    {album.releaseYear}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-text-secondary">
          {t('songs')}
        </h2>
        <SongList
          songs={songs.data?.data}
          isLoading={songs.isLoading}
          isError={songs.isError}
          emptyMessage={t('emptySongs')}
        />
      </section>
    </main>
  );
}
