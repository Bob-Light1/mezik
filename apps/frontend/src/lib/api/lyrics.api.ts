import type { Lyrics } from '@mezik/types';
import { apiFetch } from './client';

/**
 * Lyrics endpoints. `getBySong` is public and returns the lyrics record for a
 * song (optionally in a specific language), or null when none exist yet.
 */
export const lyricsApi = {
  getBySong: (songId: string, lang?: string) =>
    apiFetch<Lyrics | null>(`/lyrics/song/${songId}`, {
      query: { lang },
      anonymous: true,
    }),
};
