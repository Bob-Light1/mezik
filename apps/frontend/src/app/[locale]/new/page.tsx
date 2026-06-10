import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ChartView } from '@/components/charts/ChartView';

export const metadata: Metadata = { title: 'New' };

export default async function NewPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <ChartView board="new" />;
}
