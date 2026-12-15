import type { Config } from 'tailwindcss';
import { colors, radius, shadows, motion } from '../shared/src/tokens';

const config: Config = {
  darkMode: ['class', '[data-theme="dark"]'],
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: colors.primary,
        secondary: colors.secondary,
        neutral: colors.neutral,
        success: colors.success,
        warning: colors.warning,
        danger: colors.danger,
        info: colors.info,
        bg: 'var(--cn-bg)',
        'bg-subtle': 'var(--cn-bg-subtle)',
        'bg-editorial-dark': 'var(--cn-bg-editorial-dark)',
        surface: 'var(--cn-surface)',
        'surface-elevated': 'var(--cn-surface-elevated)',
        'text-primary': 'var(--cn-text-primary)',
        'text-secondary': 'var(--cn-text-secondary)',
        'text-muted': 'var(--cn-text-muted)',
        border: 'var(--cn-border)',
        'border-strong': 'var(--cn-border-strong)',
      },
      fontFamily: {
        display: ['var(--font-display)', 'var(--font-malayalam)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-body)', 'var(--font-malayalam)', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        display: ['calc(3.5rem * var(--cn-text-scale, 1))', { lineHeight: '1.08', letterSpacing: '-0.03em', fontWeight: '600' }],
        h1: ['calc(2.75rem * var(--cn-text-scale, 1))', { lineHeight: '1.12', letterSpacing: '-0.025em', fontWeight: '600' }],
        h2: ['calc(2.125rem * var(--cn-text-scale, 1))', { lineHeight: '1.18', letterSpacing: '-0.02em', fontWeight: '600' }],
        h3: ['calc(1.625rem * var(--cn-text-scale, 1))', { lineHeight: '1.25', letterSpacing: '-0.015em', fontWeight: '600' }],
        h4: ['calc(1.375rem * var(--cn-text-scale, 1))', { lineHeight: '1.3', letterSpacing: '-0.01em', fontWeight: '600' }],
        h5: ['calc(1.1875rem * var(--cn-text-scale, 1))', { lineHeight: '1.35', fontWeight: '600' }],
        h6: ['calc(1.0625rem * var(--cn-text-scale, 1))', { lineHeight: '1.4', fontWeight: '600' }],
        'body-lg': ['calc(1.125rem * var(--cn-text-scale, 1))', { lineHeight: '1.6' }],
        body: ['calc(1rem * var(--cn-text-scale, 1))', { lineHeight: '1.6' }],
        caption: ['calc(0.875rem * var(--cn-text-scale, 1))', { lineHeight: '1.45', fontWeight: '500' }],
      },
      borderRadius: {
        sm: `${radius.sm}px`,
        md: `${radius.md}px`,
        lg: `${radius.lg}px`,
        xl: `${radius.xl}px`,
        pill: `${radius.pill}px`,
      },
      boxShadow: {
        'cn-sm': shadows.sm,
        'cn-md': shadows.md,
        'cn-lg': shadows.lg,
      },
      transitionDuration: {
        fast: `${motion.durations.fast}ms`,
        normal: `${motion.durations.normal}ms`,
        slow: `${motion.durations.slow}ms`,
      },
      transitionTimingFunction: {
        standard: motion.easing.standard,
      },
      screens: {
        xs: '360px',
        max: '1920px',
      },
    },
  },
  plugins: [],
};

export default config;
