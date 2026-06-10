import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { LegalDocument } from '@/components/legal/LegalDocument';

export const metadata: Metadata = { title: 'Terms' };

// Effective date of the current draft; formatted per the active locale below.
const EFFECTIVE_DATE = new Date('2026-06-01T00:00:00Z');

export default async function TermsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations('legal');
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(EFFECTIVE_DATE);

  return (
    <LegalDocument
      title={t('terms.title')}
      lastUpdated={`${t('lastUpdatedLabel')}: ${date}`}
      draftNotice={t('draftNotice')}
      sections={[
        { heading: t('terms.introTitle'), body: t('terms.introBody') },
        { heading: t('terms.conductTitle'), body: t('terms.conductBody') },
        { heading: t('contactTitle'), body: t('contactBody') },
      ]}
    />
  );
}
