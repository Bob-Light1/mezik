import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ThemesGrid } from '@/components/themes/ThemesGrid';

export const metadata: Metadata = { title: 'Themes' };

export default async function ThemesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <ThemesGrid />;
}
