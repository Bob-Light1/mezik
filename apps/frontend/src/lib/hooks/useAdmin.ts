'use client';

import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { adminApi } from '@/lib/api';
import { useCurrentUser } from '@/lib/hooks/useAuth';

export const adminKeys = {
  stats: ['admin', 'stats'] as const,
  users: (page: number) => ['admin', 'users', page] as const,
};

/** True once the authenticated user is known to be an admin. */
export function useIsAdmin() {
  const { data } = useCurrentUser();
  return data?.role === 'ADMIN';
}

/** Dashboard counters. Only fetched for admins. */
export function useAdminStats() {
  const isAdmin = useIsAdmin();
  return useQuery({
    queryKey: adminKeys.stats,
    queryFn: () => adminApi.stats(),
    enabled: isAdmin,
  });
}

/** Paginated user table for the admin console. */
export function useAdminUsers(page = 1) {
  const isAdmin = useIsAdmin();
  return useQuery({
    queryKey: adminKeys.users(page),
    queryFn: () => adminApi.users(page),
    enabled: isAdmin,
    placeholderData: keepPreviousData,
  });
}

/** Bans a user, then refreshes the user table. */
export function useBanUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminApi.banUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
}

/** Unbans a user, then refreshes the user table. */
export function useUnbanUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminApi.unbanUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
}
