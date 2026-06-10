import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ArtistDetailView } from '@/components/artists/ArtistDetailView';

export const metadata: Metadata = { title: 'Artist' };

export default async function ArtistPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  return <ArtistDetailView artistId={id} />;
}
