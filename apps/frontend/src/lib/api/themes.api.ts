import type { Theme, Song, PaginatedResponse } from '@mezik/types';
import { apiFetch } from './client';

/**
 * Theme (mood/collection) endpoints. Listing and reads are public; `getSongs`
 * returns a paginated catalogue of the songs tagged with a given theme.
 */
export const themesApi = {
  list: () => apiFetch<Theme[]>('/themes', { anonymous: true }),

  getById: (id: string) => apiFetch<Theme>(`/themes/${id}`, { anonymous: true }),

  getSongs: (id: string, page = 1, limit = 20) =>
    apiFetch<PaginatedResponse<Song>>(`/themes/${id}/songs`, {
      query: { page, limit },
      anonymous: true,
    }),
};
