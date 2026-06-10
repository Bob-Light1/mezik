'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { LoginSchema, type LoginInput } from '@mezik/validation';
import { useRouter } from '@/i18n/navigation';
import { useLogin } from '@/lib/hooks/useAuth';
import { ApiError } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/**
 * Login form — the end-to-end proof of the shared-contract stack: the validation
 * schema comes from `@mezik/validation` (same schema the backend enforces), is
 * wired into react-hook-form via zodResolver, submitted through the `useLogin`
 * mutation (typed API client), and the resulting session is committed to the
 * auth store before redirecting to the player.
 */
export function LoginForm() {
  const t = useTranslations('auth');
  const router = useRouter();
  const login = useLogin();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(LoginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit((values) => {
    login.mutate(values, {
      onSuccess: () => router.push('/listen'),
      onError: (error) => {
        const message = error instanceof ApiError ? error.message : t('invalidCredentials');
        setError('root', { message });
      },
    });
  });

  const pending = isSubmitting || login.isPending;

  return (
    <form onSubmit={onSubmit} className="flex w-full max-w-sm flex-col gap-5" noValidate>
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="text-sm text-text-secondary">
          {t('email')}
        </label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          {...register('email')}
        />
        {errors.email && <p className="text-xs text-error">{errors.email.message}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-sm text-text-secondary">
          {t('password')}
        </label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={Boolean(errors.password)}
          {...register('password')}
        />
        {errors.password && <p className="text-xs text-error">{errors.password.message}</p>}
      </div>

      {errors.root && (
        <p className="text-sm text-error" role="alert">
          {errors.root.message}
        </p>
      )}

      <Button type="submit" size="lg" disabled={pending} className="mt-2">
        {pending ? t('submitting') : t('submit')}
      </Button>
    </form>
  );
}
