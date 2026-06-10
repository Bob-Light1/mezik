'use client';

import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from '@tanstack/react-query';
import type { CreateSongInput, QuerySongsInput } from '@mezik/validation';
import { songsApi } from '@/lib/api';

/**
 * Query-key factory for the song domain. Centralising keys keeps cache
 * invalidation consistent across hooks (CLAUDE.md §7.2).
 */
export const songKeys = {
  all: ['songs'] as const,
  list: (filters?: QuerySongsInput) => ['songs', filters ?? {}] as const,
  detail: (id: string) => ['song', id] as const,
  stream: (id: string) => ['song', id, 'stream'] as const,
};

/** Paginated song listing; previous page stays visible while the next loads. */
export function useSongs(filters?: QuerySongsInput) {
  return useQuery({
    queryKey: songKeys.list(filters),
    queryFn: () => songsApi.list(filters),
    placeholderData: keepPreviousData,
  });
}

/** Single song detail. */
export function useSong(id: string) {
  return useQuery({
    queryKey: songKeys.detail(id),
    queryFn: () => songsApi.getById(id),
    enabled: id.length > 0,
  });
}

/**
 * Resolves the playable stream descriptor for a song. Short stale time because
 * the descriptor carries a presigned URL / token with a limited lifetime.
 */
export function useSongStream(id: string) {
  return useQuery({
    queryKey: songKeys.stream(id),
    queryFn: () => songsApi.getStream(id),
    enabled: id.length > 0,
    staleTime: 60_000,
  });
}

/** Creates a song and invalidates the listing so it reappears with the new row. */
export function useCreateSong() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSongInput) => songsApi.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: songKeys.all });
    },
  });
}
