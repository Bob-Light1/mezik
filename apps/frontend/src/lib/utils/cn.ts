import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merges conditional class names (clsx) and de-duplicates conflicting Tailwind
 * utilities (tailwind-merge) so later classes win. This is the single helper
 * every component uses to compose className props (CLAUDE.md §10.1).
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
