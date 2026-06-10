import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ListenView } from '@/components/songs/ListenView';

export const metadata: Metadata = { title: 'Listen' };

export default async function ListenPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Client-rendered surface: the catalogue and playback are interactive and
  // depend on the in-memory player + auth state (CLAUDE.md §6).
  return <ListenView />;
}
