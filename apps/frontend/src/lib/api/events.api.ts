import type { Event } from '@mezik/types';
import { apiFetch } from './client';

/**
 * Live event (scheduled listening session) endpoints. Listing and reads are
 * public for public events; when a token is present the backend additionally
 * surfaces the caller's own private events.
 */
export const eventsApi = {
  list: () => apiFetch<Event[]>('/events'),

  getById: (id: string) => apiFetch<Event>(`/events/${id}`),
};
