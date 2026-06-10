import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { EventsView } from '@/components/events/EventsView';

export const metadata: Metadata = { title: 'Events' };

export default async function EventsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <EventsView />;
}
