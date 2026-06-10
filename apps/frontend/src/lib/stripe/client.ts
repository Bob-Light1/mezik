import { loadStripe, type Stripe } from '@stripe/stripe-js';

/**
 * Lazily-loaded, memoised Stripe.js instance. `loadStripe` injects the Stripe
 * script once and returns a shared promise, so calling this repeatedly never
 * reloads the SDK. Resolves to `null` when the publishable key is absent (e.g.
 * in environments where payments are not configured) — callers should guard.
 */
let stripePromise: Promise<Stripe | null> | null = null;

export function getStripe(): Promise<Stripe | null> {
  if (stripePromise) return stripePromise;

  const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  stripePromise = key ? loadStripe(key) : Promise.resolve(null);
  return stripePromise;
}

/** Whether a publishable key is configured, so the UI can degrade gracefully. */
export const isStripeConfigured = Boolean(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);
