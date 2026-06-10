'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ShieldCheck, ShieldOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { TwoFASetup } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useSetup2FA, useEnable2FA, useDisable2FA } from '@/lib/hooks/use2FA';

interface TwoFASectionProps {
  enabled: boolean;
}

/**
 * Two-factor (TOTP) management. When disabled, walks the user through enrolment
 * (setup → scan QR → confirm code). When enabled, requires a current code to
 * turn it off. All copy is localised; the QR is a data-URL from the backend.
 */
export function TwoFASection({ enabled }: TwoFASectionProps) {
  const t = useTranslations('settings.twoFA');
  const setup = useSetup2FA();
  const enable = useEnable2FA();
  const disable = useDisable2FA();

  const [setupData, setSetupData] = useState<TwoFASetup | null>(null);
  const [code, setCode] = useState('');

  const startSetup = () => {
    setup.mutate(undefined, { onSuccess: (data) => setSetupData(data) });
  };

  const confirmEnable = (e: React.FormEvent) => {
    e.preventDefault();
    enable.mutate(
      { totpCode: code },
      {
        onSuccess: () => {
          setSetupData(null);
          setCode('');
        },
      },
    );
  };

  const confirmDisable = (e: React.FormEvent) => {
    e.preventDefault();
    disable.mutate({ totpCode: code }, { onSuccess: () => setCode('') });
  };

  if (enabled) {
    return (
      <div className="flex flex-col gap-4">
        <p className="flex items-center gap-2 text-sm text-text-primary">
          <ShieldCheck className="h-5 w-5 text-success" aria-hidden />
          {t('enabledStatus')}
        </p>
        <form onSubmit={confirmDisable} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex flex-1 flex-col gap-2">
            <span className="text-sm text-text-secondary">{t('codeLabel')}</span>
            <Input
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="000000"
            />
          </label>
          <Button
            type="submit"
            variant="outline"
            disabled={code.length !== 6 || disable.isPending}
          >
            <ShieldOff className="h-4 w-4" aria-hidden />
            {disable.isPending ? t('disabling') : t('disable')}
          </Button>
        </form>
        {disable.isError && (
          <p className="text-sm text-error" role="alert">
            {t('invalidCode')}
          </p>
        )}
      </div>
    );
  }

  if (!setupData) {
    return (
      <div className="flex flex-col gap-4">
        <p className="flex items-center gap-2 text-sm text-text-secondary">
          <ShieldOff className="h-5 w-5" aria-hidden />
          {t('disabledStatus')}
        </p>
        <Button type="button" onClick={startSetup} disabled={setup.isPending} className="self-start">
          <ShieldCheck className="h-4 w-4" aria-hidden />
          {setup.isPending ? t('starting') : t('enable')}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-text-secondary">{t('scanInstructions')}</p>
      <Image
        src={setupData.qrCode}
        alt={t('qrAlt')}
        width={176}
        height={176}
        unoptimized
        className="rounded-lg border border-border bg-white p-2"
      />
      <p className="text-xs text-text-secondary">
        {t('manualEntry')}{' '}
        <code className="rounded bg-bg-elevated px-1.5 py-0.5 text-text-primary">
          {setupData.secret}
        </code>
      </p>
      <form onSubmit={confirmEnable} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-2">
          <span className="text-sm text-text-secondary">{t('codeLabel')}</span>
          <Input
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="000000"
          />
        </label>
        <Button type="submit" disabled={code.length !== 6 || enable.isPending}>
          {enable.isPending ? t('enabling') : t('confirm')}
        </Button>
      </form>
      {enable.isError && (
        <p className="text-sm text-error" role="alert">
          {t('invalidCode')}
        </p>
      )}
    </div>
  );
}
