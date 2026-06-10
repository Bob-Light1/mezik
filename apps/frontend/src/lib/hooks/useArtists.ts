'use client';

import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { artistsApi, songsApi } from '@/lib/api';

export const artistKeys = {
  all: ['artists'] as const,
  list: (page: number, limit: number) => ['artists', page, limit] as const,
  detail: (id: string) => ['artist', id] as const,
  songs: (id: string, page: number, limit: number) =>
    ['artist', id, 'songs', page, limit] as const,
};

/** Paginated directory of artists. */
export function useArtists(page = 1, limit = 24) {
  return useQuery({
    queryKey: artistKeys.list(page, limit),
    queryFn: () => artistsApi.list(page, limit),
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
  });
}

/** A single artist's profile (with albums and a song count). */
export function useArtist(id: string) {
  return useQuery({
    queryKey: artistKeys.detail(id),
    queryFn: () => artistsApi.getById(id),
    enabled: id.length > 0,
  });
}

/** Paginated catalogue of an artist's published songs. */
export function useArtistSongs(id: string, page = 1, limit = 50) {
  return useQuery({
    queryKey: artistKeys.songs(id, page, limit),
    queryFn: () => songsApi.list({ artistId: id, page, limit }),
    enabled: id.length > 0,
    placeholderData: keepPreviousData,
  });
}
