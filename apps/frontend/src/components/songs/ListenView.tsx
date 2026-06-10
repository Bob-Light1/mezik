'use client';

import { useTranslations } from 'next-intl';
import { useSongs } from '@/lib/hooks/useSongs';
import { usePlayerStore } from '@/lib/stores/player.store';
import { SongCard } from '@/components/songs/SongCard';
import { LyricsPanel } from '@/components/lyrics/LyricsPanel';
import { Skeleton } from '@/components/common/Skeleton';

/**
 * Listening surface: the published catalogue, where selecting a track loads it
 * into the global player with the whole list as the queue. Exercises the full
 * data path — `useSongs` (React Query over the typed client) → `playerStore` →
 * the headless AudioEngine and persistent PlayerBar.
 */
export function ListenView() {
  const t = useTranslations('listen');
  const tCommon = useTranslations('common');
  const tLyrics = useTranslations('lyrics');
  const { data, isLoading, isError } = useSongs({ page: 1, limit: 20, isPublished: true });

  const playSong = usePlayerStore((s) => s.playSong);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  const songs = data?.data ?? [];

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <h1 className="mb-8 font-[var(--font-display)] text-3xl font-semibold text-text-primary">
        {t('title')}
      </h1>

      {isError && (
        <p className="text-sm text-error" role="alert">
          {tCommon('error')}
        </p>
      )}

      {isLoading && (
        <ul className="flex flex-col gap-2" aria-busy="true">
          {Array.from({ length: 8 }).map((_, i) => (
            <li key={i}>
              <Skeleton className="h-[72px] w-full" />
            </li>
          ))}
        </ul>
      )}

      {!isLoading && !isError && songs.length === 0 && (
        <p className="text-sm text-text-secondary">{t('empty')}</p>
      )}

      {!isLoading && songs.length > 0 && (
        <ul className="flex flex-col gap-1">
          {songs.map((song) => {
            const isActive = currentSong?.id === song.id;
            return (
              <li key={song.id}>
                <SongCard
                  song={song}
                  isActive={isActive}
                  isPlaying={isActive && isPlaying}
                  onPlay={() => (isActive ? togglePlay() : playSong(song, songs))}
                />
              </li>
            );
          })}
        </ul>
      )}

      {currentSong && (
        <section className="mt-12 border-t border-border pt-8">
          <h2 className="mb-6 font-[var(--font-display)] text-2xl font-semibold text-text-primary">
            {tLyrics('title')}
          </h2>
          <LyricsPanel songId={currentSong.id} />
        </section>
      )}
    </main>
  );
}
