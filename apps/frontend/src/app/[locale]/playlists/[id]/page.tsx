import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PlaylistDetailView } from '@/components/playlists/PlaylistDetailView';

export const metadata: Metadata = { title: 'Playlist' };

export default async function PlaylistPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  return <PlaylistDetailView playlistId={id} />;
}
