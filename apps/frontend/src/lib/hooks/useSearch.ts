'use client';

import { useEffect, useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { searchApi, type SearchType } from '@/lib/api';

export const searchKeys = {
  query: (q: string, type: SearchType) => ['search', type, q] as const,
};

/** Debounces a rapidly-changing value, emitting it only after `delay` ms of calm. */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

/**
 * Federated search. The query is only issued once the (already debounced) term
 * is non-empty; previous results stay visible while the next set loads.
 */
export function useSearch(q: string, type: SearchType = 'all') {
  const trimmed = q.trim();
  return useQuery({
    queryKey: searchKeys.query(trimmed, type),
    queryFn: () => searchApi.query(trimmed, type),
    enabled: trimmed.length > 0,
    placeholderData: keepPreviousData,
  });
}
