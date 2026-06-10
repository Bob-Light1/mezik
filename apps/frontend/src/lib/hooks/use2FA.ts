'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Verify2FAInput } from '@mezik/validation';
import { authApi } from '@/lib/api';
import { authKeys } from '@/lib/hooks/useAuth';

/** Starts TOTP enrolment; returns the secret + QR code to display. */
export function useSetup2FA() {
  return useMutation({
    mutationFn: () => authApi.setup2FA(),
  });
}

/** Confirms enrolment with a 6-digit code and refreshes the user (now 2FA-on). */
export function useEnable2FA() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Verify2FAInput) => authApi.enable2FA(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: authKeys.me });
    },
  });
}

/** Disables 2FA, gated by a current code, and refreshes the user. */
export function useDisable2FA() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Verify2FAInput) => authApi.disable2FA(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: authKeys.me });
    },
  });
}
