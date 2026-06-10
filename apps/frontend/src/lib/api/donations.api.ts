import type { PaginatedResponse } from '@mezik/types';
import { apiFetch } from './client';

/** Body for opening a donation (amount is in cents; backend minimum is 100). */
export interface CreateDonationInput {
  artistId: string;
  amount: number;
  currency?: string;
  message?: string;
}

/** Result of `POST /donations`: the Stripe client secret to confirm payment. */
export interface DonationIntent {
  clientSecret: string;
  donationId: string;
}

/** A completed/visible donation row as returned by the artist feed. */
export interface DonationRow {
  id: string;
  amount: number;
  currency: string;
  message: string | null;
  createdAt: string;
  senderUser?: { displayName: string | null; username: string } | null;
}

/**
 * Donation endpoints. Creating a payment intent is authenticated; the artist
 * donation feed is paginated.
 */
export const donationsApi = {
  createIntent: (input: CreateDonationInput) =>
    apiFetch<DonationIntent>('/donations', { method: 'POST', json: input }),

  byArtist: (artistId: string, page = 1, limit = 20) =>
    apiFetch<PaginatedResponse<DonationRow>>(`/donations/artist/${artistId}`, {
      query: { page, limit },
    }),
};
