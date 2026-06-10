'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { LoginInput, RegisterInput } from '@mezik/validation';
import { authApi, type AuthSession } from '@/lib/api';
import { useAuthStore } from '@/lib/stores/auth.store';

export const authKeys = {
  me: ['me'] as const,
};

/**
 * Current authenticated user. Only runs once an access token is present in the
 * store (set after login or a successful silent refresh), so anonymous visitors
 * never trigger a 401.
 */
export function useCurrentUser() {
  const accessToken = useAuthStore((s) => s.accessToken);
  return useQuery({
    queryKey: authKeys.me,
    queryFn: () => authApi.me(),
    enabled: Boolean(accessToken),
    staleTime: 5 * 60_000,
  });
}

/** Logs in and commits the returned session to the in-memory auth store. */
export function useLogin() {
  const setSession = useAuthStore((s) => s.setSession);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) => authApi.login(input),
    onSuccess: (session: AuthSession) => {
      setSession(session.user, session.accessToken);
      queryClient.setQueryData(authKeys.me, session.user);
    },
  });
}

/** Registers a new account and commits the returned session. */
export function useRegister() {
  const setSession = useAuthStore((s) => s.setSession);
  return useMutation({
    mutationFn: (input: RegisterInput) => authApi.register(input),
    onSuccess: (session: AuthSession) => {
      setSession(session.user, session.accessToken);
    },
  });
}

/** Logs out on the backend (clears the refresh cookie) and resets local state. */
export function useLogout() {
  const logout = useAuthStore((s) => s.logout);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => {
      logout();
      queryClient.clear();
    },
  });
}
