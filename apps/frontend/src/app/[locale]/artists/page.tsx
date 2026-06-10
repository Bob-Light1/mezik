import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ArtistsView } from '@/components/artists/ArtistsView';

export const metadata: Metadata = { title: 'Artists' };

export default async function ArtistsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <ArtistsView />;
}
