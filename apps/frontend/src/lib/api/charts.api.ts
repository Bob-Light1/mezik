import type { Song } from '@mezik/types';
import { apiFetch } from './client';

/**
 * Editorial charts. All three endpoints are public and return a flat, already
 * ranked list of songs (the backend caps `limit` at 50). They power the `/new`,
 * `/best` and trending surfaces.
 */
export const chartsApi = {
  new: (limit = 20) =>
    apiFetch<Song[]>('/charts/new', { query: { limit }, anonymous: true }),

  best: (limit = 20) =>
    apiFetch<Song[]>('/charts/best', { query: { limit }, anonymous: true }),

  trending: (limit = 20) =>
    apiFetch<Song[]>('/charts/trending', { query: { limit }, anonymous: true }),
};
