'use client';

import { useMemo, useState } from 'react';
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { Heart } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuthStore } from '@/lib/stores/auth.store';
import { useCreateDonation } from '@/lib/hooks/useDonations';
import { getStripe, isStripeConfigured } from '@/lib/stripe/client';

const PRESETS_CENTS = [500, 1000, 2500, 5000];
const MIN_CENTS = 100;

interface DonateFormProps {
  artistId: string;
}

/**
 * Two-phase donation flow. Phase 1 collects an amount and optional message and
 * opens a payment intent; phase 2 mounts Stripe Elements against the returned
 * client secret to capture and confirm the card. Confirmation uses
 * `redirect: 'if_required'` so most cards complete inline.
 */
export function DonateForm({ artistId }: DonateFormProps) {
  const t = useTranslations('donate');
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const createDonation = useCreateDonation();

  const [amount, setAmount] = useState(PRESETS_CENTS[1]);
  const [custom, setCustom] = useState('');
  const [message, setMessage] = useState('');
  const [clientSecret, setClientSecret] = useState<string | null>(null);

  const stripePromise = useMemo(() => getStripe(), []);

  const effectiveAmount = custom ? Math.round(Number(custom) * 100) : amount;
  const amountValid = Number.isFinite(effectiveAmount) && effectiveAmount >= MIN_CENTS;

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amountValid) return;
    createDonation.mutate(
      { artistId, amount: effectiveAmount, message: message.trim() || undefined },
      { onSuccess: (intent) => setClientSecret(intent.clientSecret) },
    );
  };

  if (!isAuthenticated) {
    return (
      <p className="text-sm text-text-secondary">
        {t('signInPrompt')}{' '}
        <Link href="/login" className="text-accent-gold hover:underline">
          {t('signIn')}
        </Link>
      </p>
    );
  }

  if (!isStripeConfigured) {
    return <p className="text-sm text-text-secondary">{t('notConfigured')}</p>;
  }

  // Phase 2 — payment capture once the intent exists.
  if (clientSecret) {
    return (
      <Elements
        stripe={stripePromise}
        options={{ clientSecret, appearance: { theme: 'night', labels: 'floating' } }}
      >
        <PaymentSection amountCents={effectiveAmount} />
      </Elements>
    );
  }

  // Phase 1 — amount + message.
  return (
    <form onSubmit={handleStart} className="flex flex-col gap-6">
      <fieldset>
        <legend className="mb-3 text-sm font-medium text-text-primary">{t('amountLabel')}</legend>
        <div className="flex flex-wrap gap-2">
          {PRESETS_CENTS.map((cents) => (
            <button
              key={cents}
              type="button"
              onClick={() => {
                setAmount(cents);
                setCustom('');
              }}
              aria-pressed={!custom && amount === cents}
              className={`rounded-lg border px-4 py-2 text-sm transition-colors ${
                !custom && amount === cents
                  ? 'border-accent-gold bg-accent-gold text-bg-primary'
                  : 'border-border text-text-primary hover:border-accent-gold'
              }`}
            >
              ${(cents / 100).toFixed(0)}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium text-text-primary">{t('customAmount')}</span>
        <Input
          type="number"
          min={1}
          step="1"
          inputMode="decimal"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder="25"
        />
      </label>

      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium text-text-primary">{t('messageLabel')}</span>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder={t('messagePlaceholder')}
          className="rounded-lg border border-border bg-bg-secondary px-4 py-3 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
        />
      </label>

      {createDonation.isError && (
        <p className="text-sm text-error" role="alert">
          {t('error')}
        </p>
      )}

      <Button type="submit" disabled={!amountValid || createDonation.isPending}>
        <Heart className="h-4 w-4" aria-hidden />
        {createDonation.isPending
          ? t('preparing')
          : t('continue', { amount: (effectiveAmount / 100).toFixed(2) })}
      </Button>
    </form>
  );
}

/** Inner step rendered inside <Elements>: collects and confirms the card. */
function PaymentSection({ amountCents }: { amountCents: number }) {
  const t = useTranslations('donate');
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [succeeded, setSucceeded] = useState(false);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setSubmitting(true);
    setError(null);

    const result = await stripe.confirmPayment({ elements, redirect: 'if_required' });
    if (result.error) {
      setError(result.error.message ?? t('error'));
    } else if (result.paymentIntent?.status === 'succeeded') {
      setSucceeded(true);
    }
    setSubmitting(false);
  };

  if (succeeded) {
    return (
      <div className="rounded-xl border border-border bg-bg-elevated p-6 text-center">
        <Heart className="mx-auto mb-3 h-8 w-8 text-accent-gold" aria-hidden />
        <p className="text-sm text-text-primary">{t('success')}</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleConfirm} className="flex flex-col gap-6">
      <PaymentElement />
      {error && (
        <p className="text-sm text-error" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" disabled={!stripe || submitting}>
        {submitting ? t('processing') : t('pay', { amount: (amountCents / 100).toFixed(2) })}
      </Button>
    </form>
  );
}
