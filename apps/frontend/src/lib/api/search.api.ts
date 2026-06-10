import type { SearchResults } from '@mezik/types';
import { apiFetch } from './client';

/** Which entity buckets a search should cover. */
export type SearchType = 'song' | 'artist' | 'album' | 'theme' | 'all';

/**
 * Federated full-text search. Public endpoint; returns one bucket per requested
 * entity type (`all` returns every bucket). The backend caps `limit` at 50.
 */
export const searchApi = {
  query: (q: string, type: SearchType = 'all', page = 1, limit = 20) =>
    apiFetch<SearchResults>('/search', {
      query: { q, type, page, limit },
      anonymous: true,
    }),
};
