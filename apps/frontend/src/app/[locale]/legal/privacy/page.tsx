import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { LegalDocument } from '@/components/legal/LegalDocument';

export const metadata: Metadata = { title: 'Privacy' };

// Effective date of the current draft; formatted per the active locale below.
const EFFECTIVE_DATE = new Date('2026-06-01T00:00:00Z');

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations('legal');
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(EFFECTIVE_DATE);

  return (
    <LegalDocument
      title={t('privacy.title')}
      lastUpdated={`${t('lastUpdatedLabel')}: ${date}`}
      draftNotice={t('draftNotice')}
      sections={[
        { heading: t('privacy.introTitle'), body: t('privacy.introBody') },
        { heading: t('privacy.dataTitle'), body: t('privacy.dataBody') },
        { heading: t('contactTitle'), body: t('contactBody') },
      ]}
    />
  );
}
