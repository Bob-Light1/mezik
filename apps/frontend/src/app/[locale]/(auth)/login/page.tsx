import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { LoginForm } from '@/components/auth/LoginForm';

export const metadata: Metadata = { title: 'Sign in' };

export default async function LoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations('auth');

  return (
    <main className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center gap-8 px-6">
      <div className="text-center">
        <h1 className="font-[var(--font-display)] text-3xl font-semibold text-text-primary">
          {t('loginTitle')}
        </h1>
        <p className="mt-2 text-sm text-text-secondary">{t('loginSubtitle')}</p>
      </div>

      <LoginForm />

      <p className="text-sm text-text-secondary">
        {t('noAccount')}{' '}
        <Link href="/register" className="text-accent-gold hover:text-accent-gold-dim">
          {t('register')}
        </Link>
      </p>
    </main>
  );
}
