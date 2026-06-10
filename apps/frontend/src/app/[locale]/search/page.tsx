import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { SearchView } from '@/components/search/SearchView';

export const metadata: Metadata = { title: 'Search' };

export default async function SearchPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <SearchView />;
}
