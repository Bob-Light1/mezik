'use client';

import { useTranslations } from 'next-intl';
import type { Song } from '@mezik/types';
import { usePlayerStore } from '@/lib/stores/player.store';
import { SongCard } from '@/components/songs/SongCard';
import { Skeleton } from '@/components/common/Skeleton';

interface SongListProps {
  songs: Song[] | undefined;
  isLoading?: boolean;
  isError?: boolean;
  /** Message shown when the (loaded, non-error) list is empty. */
  emptyMessage?: string;
}

/**
 * Reusable catalogue list wired to the global player. Selecting a row loads it
 * into the player with the whole list as the queue; the active track toggles
 * play/pause. Centralises the loading / error / empty states so every catalogue
 * surface (charts, themes, search, playlists) renders consistently.
 */
export function SongList({ songs, isLoading, isError, emptyMessage }: SongListProps) {
  const tCommon = useTranslations('common');
  const playSong = usePlayerStore((s) => s.playSong);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  if (isError) {
    return (
      <p className="text-sm text-error" role="alert">
        {tCommon('error')}
      </p>
    );
  }

  if (isLoading) {
    return (
      <ul className="flex flex-col gap-2" aria-busy="true">
        {Array.from({ length: 8 }).map((_, i) => (
          <li key={i}>
            <Skeleton className="h-[72px] w-full" />
          </li>
        ))}
      </ul>
    );
  }

  const list = songs ?? [];
  if (list.length === 0) {
    return <p className="text-sm text-text-secondary">{emptyMessage ?? tCommon('empty')}</p>;
  }

  return (
    <ul className="flex flex-col gap-1">
      {list.map((song) => {
        const isActive = currentSong?.id === song.id;
        return (
          <li key={song.id}>
            <SongCard
              song={song}
              isActive={isActive}
              isPlaying={isActive && isPlaying}
              onPlay={() => (isActive ? togglePlay() : playSong(song, list))}
            />
          </li>
        );
      })}
    </ul>
  );
}
