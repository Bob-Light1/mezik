'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { usePlaylist } from '@/lib/hooks/usePlaylists';
import { SongList } from '@/components/songs/SongList';

interface PlaylistDetailViewProps {
  playlistId: string;
}

/** A playlist header plus its ordered songs, wired to the player via SongList. */
export function PlaylistDetailView({ playlistId }: PlaylistDetailViewProps) {
  const t = useTranslations('playlists');
  const { data, isLoading, isError } = usePlaylist(playlistId);

  // Unwrap the join rows into bare songs, preserving the stored order.
  const songs = data?.songs
    ?.slice()
    .sort((a, b) => a.position - b.position)
    .map((entry) => entry.song);

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Link href="/playlists" className="text-sm text-text-secondary hover:text-text-primary">
        ← {t('backToPlaylists')}
      </Link>

      <h1 className="mb-8 mt-4 font-[var(--font-display)] text-3xl font-semibold text-text-primary">
        {data?.name ?? '…'}
      </h1>

      <SongList
        songs={songs}
        isLoading={isLoading}
        isError={isError}
        emptyMessage={t('emptySongs')}
      />
    </main>
  );
}
