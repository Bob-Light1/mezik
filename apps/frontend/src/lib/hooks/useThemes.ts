'use client';

import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { themesApi } from '@/lib/api';

export const themeKeys = {
  all: ['themes'] as const,
  detail: (id: string) => ['theme', id] as const,
  songs: (id: string, page: number, limit: number) =>
    ['theme', id, 'songs', page, limit] as const,
};

/** All available themes (moods/collections). */
export function useThemes() {
  return useQuery({
    queryKey: themeKeys.all,
    queryFn: () => themesApi.list(),
    staleTime: 5 * 60_000,
  });
}

/** A single theme's metadata. */
export function useTheme(id: string) {
  return useQuery({
    queryKey: themeKeys.detail(id),
    queryFn: () => themesApi.getById(id),
    enabled: id.length > 0,
  });
}

/** Paginated catalogue of songs tagged with a theme. */
export function useThemeSongs(id: string, page = 1, limit = 20) {
  return useQuery({
    queryKey: themeKeys.songs(id, page, limit),
    queryFn: () => themesApi.getSongs(id, page, limit),
    enabled: id.length > 0,
    placeholderData: keepPreviousData,
  });
}
