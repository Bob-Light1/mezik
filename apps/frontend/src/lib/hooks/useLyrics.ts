'use client';

import { useQuery } from '@tanstack/react-query';
import { lyricsApi } from '@/lib/api';

export const lyricsKeys = {
  bySong: (songId: string, lang?: string) =>
    ['lyrics', songId, lang ?? 'original'] as const,
};

/**
 * Fetches a song's lyrics (synced timestamps + raw content). Cached generously
 * because lyrics rarely change; only runs once a song id is present.
 */
export function useLyrics(songId: string, lang?: string) {
  return useQuery({
    queryKey: lyricsKeys.bySong(songId, lang),
    queryFn: () => lyricsApi.getBySong(songId, lang),
    enabled: songId.length > 0,
    staleTime: 10 * 60_000,
  });
}
