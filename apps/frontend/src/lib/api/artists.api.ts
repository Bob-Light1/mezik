import type { ArtistListItem, ArtistDetail, PaginatedResponse } from '@mezik/types';
import { apiFetch } from './client';

/**
 * Artist endpoints. Listing and reads are public; `getById` embeds the artist's
 * albums and a song count. An artist's catalogue is fetched separately via the
 * songs endpoint filtered by `artistId` (see `songsApi.list`).
 */
export const artistsApi = {
  list: (page = 1, limit = 24) =>
    apiFetch<PaginatedResponse<ArtistListItem>>('/artists', {
      query: { page, limit },
      anonymous: true,
    }),

  getById: (id: string) => apiFetch<ArtistDetail>(`/artists/${id}`, { anonymous: true }),
};
