import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

/**
 * Pulsing placeholder used inside <Suspense> fallbacks so data-fetching pages
 * reserve layout space and avoid cumulative layout shift (CLAUDE.md §12.2).
 */
export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('animate-pulse rounded-lg bg-bg-elevated', className)}
      {...props}
    />
  );
}
