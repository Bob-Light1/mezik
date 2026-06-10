'use client';

import { useQuery } from '@tanstack/react-query';
import { chartsApi } from '@/lib/api';

/** Query keys for the editorial charts. `kind` distinguishes the three boards. */
export const chartKeys = {
  all: ['charts'] as const,
  board: (kind: 'new' | 'best' | 'trending', limit: number) =>
    ['charts', kind, limit] as const,
};

/** Freshly released songs (`/charts/new`). */
export function useNewSongs(limit = 20, enabled = true) {
  return useQuery({
    queryKey: chartKeys.board('new', limit),
    queryFn: () => chartsApi.new(limit),
    enabled,
  });
}

/** Most-liked songs of all time (`/charts/best`). */
export function useBestSongs(limit = 20, enabled = true) {
  return useQuery({
    queryKey: chartKeys.board('best', limit),
    queryFn: () => chartsApi.best(limit),
    enabled,
  });
}

/** Songs trending on recent play activity (`/charts/trending`). */
export function useTrendingSongs(limit = 20) {
  return useQuery({
    queryKey: chartKeys.board('trending', limit),
    queryFn: () => chartsApi.trending(limit),
    staleTime: 60_000,
  });
}
