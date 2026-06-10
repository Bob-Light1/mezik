import type { Playlist, PlaylistSummary, PlaylistSong } from '@mezik/types';
import { apiFetch } from './client';

/** Body for creating a playlist (mirrors the backend `CreatePlaylistSchema`). */
export interface CreatePlaylistInput {
  name: string;
  isPublic?: boolean;
}

/** Body for updating a playlist; all fields optional. */
export type UpdatePlaylistInput = Partial<CreatePlaylistInput>;

/**
 * Playlist endpoints. Every route is authenticated — the backend scopes results
 * to the current user, so the client never passes a user id. Listing returns
 * lightweight summaries (`_count` only); `getById` returns the full ordered set.
 */
export const playlistsApi = {
  list: () => apiFetch<PlaylistSummary[]>('/playlists'),

  getById: (id: string) => apiFetch<Playlist>(`/playlists/${id}`),

  create: (input: CreatePlaylistInput) =>
    apiFetch<PlaylistSummary>('/playlists', { method: 'POST', json: input }),

  update: (id: string, input: UpdatePlaylistInput) =>
    apiFetch<PlaylistSummary>(`/playlists/${id}`, { method: 'PATCH', json: input }),

  remove: (id: string) =>
    apiFetch<{ message: string }>(`/playlists/${id}`, { method: 'DELETE' }),

  addSong: (id: string, songId: string) =>
    apiFetch<PlaylistSong>(`/playlists/${id}/songs`, { method: 'POST', json: { songId } }),

  removeSong: (id: string, songId: string) =>
    apiFetch<{ message: string }>(`/playlists/${id}/songs/${songId}`, { method: 'DELETE' }),

  reorder: (id: string, orderedSongIds: string[]) =>
    apiFetch<{ message: string }>(`/playlists/${id}/reorder`, {
      method: 'PATCH',
      json: { orderedSongIds },
    }),
};
