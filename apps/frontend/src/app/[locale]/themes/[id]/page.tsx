import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ThemeDetailView } from '@/components/themes/ThemeDetailView';

export const metadata: Metadata = { title: 'Theme' };

export default async function ThemePage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  return <ThemeDetailView themeId={id} />;
}
