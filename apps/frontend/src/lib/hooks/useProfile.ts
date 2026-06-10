'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { PublicUser } from '@mezik/types';
import type { UpdateUserInput } from '@mezik/validation';
import { usersApi } from '@/lib/api';
import { useAuthStore } from '@/lib/stores/auth.store';
import { authKeys } from '@/lib/hooks/useAuth';

/** Updates the current user's profile and refreshes the cached `me` query. */
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateUserInput) => usersApi.update(input),
    onSuccess: (user: PublicUser) => {
      queryClient.setQueryData(authKeys.me, user);
    },
  });
}

/** Permanently deletes the current account, then clears all local auth state. */
export function useDeleteAccount() {
  const logout = useAuthStore((s) => s.logout);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => usersApi.remove(),
    onSuccess: () => {
      logout();
      queryClient.clear();
    },
  });
}
