import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { DonateForm } from '@/components/donations/DonateForm';

export const metadata: Metadata = { title: 'Support an artist' };

export default async function DonatePage({
  params,
}: {
  params: Promise<{ locale: string; artistId: string }>;
}) {
  const { locale, artistId } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('donate');

  return (
    <main className="mx-auto w-full max-w-lg px-6 py-10">
      <h1 className="mb-2 font-[var(--font-display)] text-3xl font-semibold text-text-primary">
        {t('title')}
      </h1>
      <p className="mb-8 text-sm text-text-secondary">{t('subtitle')}</p>
      <DonateForm artistId={artistId} />
    </main>
  );
}
