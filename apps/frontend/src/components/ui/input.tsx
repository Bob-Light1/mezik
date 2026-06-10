import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

/**
 * Text input styled with the dark-luxury tokens. Pairs with react-hook-form via
 * `register` (CLAUDE.md §10.2); error styling is driven by `aria-invalid`.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex h-11 w-full rounded-lg border border-border bg-bg-secondary px-4 text-sm text-text-primary placeholder:text-text-secondary',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'aria-[invalid=true]:border-error aria-[invalid=true]:focus-visible:ring-error',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';
