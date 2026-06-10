'use client';

import { Calendar } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useEvents } from '@/lib/hooks/useEvents';
import { Skeleton } from '@/components/common/Skeleton';

/** Upcoming listening events, ordered by schedule with a localised date/time. */
export function EventsView() {
  const t = useTranslations('events');
  const tCommon = useTranslations('common');
  const format = useFormatter();
  const { data, isLoading, isError } = useEvents();

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <h1 className="mb-2 font-[var(--font-display)] text-3xl font-semibold text-text-primary">
        {t('title')}
      </h1>
      <p className="mb-8 text-sm text-text-secondary">{t('subtitle')}</p>

      {isError && (
        <p className="text-sm text-error" role="alert">
          {tCommon('error')}
        </p>
      )}

      {isLoading && (
        <ul className="flex flex-col gap-3" aria-busy="true">
          {Array.from({ length: 4 }).map((_, i) => (
            <li key={i}>
              <Skeleton className="h-24 w-full" />
            </li>
          ))}
        </ul>
      )}

      {!isLoading && !isError && (data?.length ?? 0) === 0 && (
        <p className="text-sm text-text-secondary">{t('empty')}</p>
      )}

      {!isLoading && data && data.length > 0 && (
        <ul className="flex flex-col gap-3">
          {data.map((event) => (
            <li
              key={event.id}
              className="flex gap-4 rounded-xl border border-border bg-bg-elevated p-5"
            >
              <Calendar className="mt-1 h-5 w-5 shrink-0 text-accent-gold" aria-hidden />
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-base font-medium text-text-primary">
                  {event.title}
                </h2>
                {event.artist && (
                  <p className="text-xs text-text-secondary">{event.artist.stageName}</p>
                )}
                <p className="mt-1 text-sm text-accent-gold">
                  {format.dateTime(new Date(event.scheduledAt), {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </p>
                {event.description && (
                  <p className="mt-2 line-clamp-2 text-sm text-text-secondary">
                    {event.description}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
