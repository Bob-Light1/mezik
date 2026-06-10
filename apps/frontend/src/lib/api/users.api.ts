import type { PublicUser, Song, PaginatedResponse } from '@mezik/types';
import type { UpdateUserInput } from '@mezik/validation';
import { apiFetch } from './client';

/**
 * Current-user (self-service) endpoints under `/users/me`. Profile reads also
 * have {@link authApi.me}; these cover mutations and the liked-songs library.
 */
export const usersApi = {
  me: () => apiFetch<PublicUser>('/users/me'),

  update: (input: UpdateUserInput) =>
    apiFetch<PublicUser>('/users/me', { method: 'PATCH', json: input }),

  remove: () => apiFetch<{ message: string }>('/users/me', { method: 'DELETE' }),

  likes: (page = 1, limit = 20) =>
    apiFetch<PaginatedResponse<Song>>('/users/me/likes', { query: { page, limit } }),
};
