'use client';

import { useQuery } from '@tanstack/react-query';
import { eventsApi } from '@/lib/api';

export const eventKeys = {
  all: ['events'] as const,
  detail: (id: string) => ['event', id] as const,
};

/** Upcoming public events (plus the caller's own, when authenticated). */
export function useEvents() {
  return useQuery({
    queryKey: eventKeys.all,
    queryFn: () => eventsApi.list(),
  });
}

/** A single event with its scheduled line-up. */
export function useEvent(id: string) {
  return useQuery({
    queryKey: eventKeys.detail(id),
    queryFn: () => eventsApi.getById(id),
    enabled: id.length > 0,
  });
}
