import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';

// Home / landing page. Statically rendered per locale (ISR at the route level).
export const revalidate = 3600;

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations('home');

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 px-6 text-center">
      <h1 className="max-w-3xl font-[var(--font-display)] text-5xl font-semibold tracking-tight text-text-primary sm:text-6xl">
        {t('tagline')}
      </h1>
      <p className="max-w-xl text-lg text-text-secondary">{t('subtitle')}</p>
      <Link
        href="/listen"
        className="rounded-lg bg-accent-gold px-8 py-3 font-medium text-bg-primary transition-colors hover:bg-accent-gold-dim"
      >
        {t('cta')}
      </Link>
    </main>
  );
}
