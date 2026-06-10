'use client';

import { useMutation } from '@tanstack/react-query';
import { donationsApi, type CreateDonationInput } from '@/lib/api';

/**
 * Opens a donation payment intent on the backend, yielding the Stripe client
 * secret the {@link DonateForm} confirms with Stripe Elements.
 */
export function useCreateDonation() {
  return useMutation({
    mutationFn: (input: CreateDonationInput) => donationsApi.createIntent(input),
  });
}
