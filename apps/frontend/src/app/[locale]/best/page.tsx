import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ChartView } from '@/components/charts/ChartView';

export const metadata: Metadata = { title: 'Best' };

export default async function BestPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <ChartView board="best" />;
}
