import type { Config } from 'tailwindcss';

/**
 * Dark luxury design system. Every colour is exposed as a CSS custom property
 * in globals.css and referenced here through the `var(--token)` indirection so
 * that JSX never hardcodes hex values (see CLAUDE.md §5).
 */
const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: 'var(--color-bg-primary)',
          secondary: 'var(--color-bg-secondary)',
          elevated: 'var(--color-bg-elevated)',
        },
        accent: {
          gold: 'var(--color-accent-gold)',
          'gold-dim': 'var(--color-accent-gold-dim)',
        },
        text: {
          primary: 'var(--color-text-primary)',
          secondary: 'var(--color-text-secondary)',
          disabled: 'var(--color-text-disabled)',
        },
        border: 'var(--color-border)',
        error: 'var(--color-error)',
        success: 'var(--color-success)',
      },
      borderRadius: {
        lg: '0.625rem',
        xl: '0.875rem',
        '2xl': '1.25rem',
      },
    },
  },
  plugins: [],
};

export default config;
