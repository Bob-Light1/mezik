import type { Song, PaginatedResponse, StreamDescriptor } from '@mezik/types';
import type {
  CreateSongInput,
  UpdateSongInput,
  QuerySongsInput,
} from '@mezik/validation';
import { apiFetch } from './client';

/**
 * Song catalogue endpoints. List/query parameters and mutation bodies reuse the
 * shared `@mezik/validation` inputs; responses are typed with the shared
 * `@mezik/types` entities so the player and listing UIs stay in sync with the API.
 */
export const songsApi = {
  list: (query?: QuerySongsInput) =>
    apiFetch<PaginatedResponse<Song>>('/songs', {
      query: query as Record<string, string | number | boolean | undefined> | undefined,
      anonymous: true,
    }),

  getById: (id: string) => apiFetch<Song>(`/songs/${id}`, { anonymous: true }),

  /** Resolves what the caller may play (preview, HLS manifest, or original file). */
  getStream: (id: string) => apiFetch<StreamDescriptor>(`/songs/${id}/stream`),

  create: (input: CreateSongInput) =>
    apiFetch<Song>('/songs', { method: 'POST', json: input }),

  update: (id: string, input: UpdateSongInput) =>
    apiFetch<Song>(`/songs/${id}`, { method: 'PATCH', json: input }),

  remove: (id: string) => apiFetch<void>(`/songs/${id}`, { method: 'DELETE' }),
};
