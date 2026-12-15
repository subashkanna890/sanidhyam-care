import { accessibility, colors, radius, spacing, themes, typography } from '@sanidhyam/shared';

export type MobileThemeMode = 'light' | 'dark' | 'highContrast';

export function getMobileTheme(mode: MobileThemeMode = 'light', largeText = false) {
  const palette = themes[mode];
  const scale = largeText ? typography.largeTextMultiplier : 1;

  return {
    colors: {
      ...colors,
      ...palette,
    },
    spacing,
    radius,
    minTapTarget: accessibility.minTapTargetPx,
    typeScale: {
      h1: Math.round(28 * scale),
      h2: Math.round(22 * scale),
      h3: Math.round(19 * scale),
      body: Math.round(16 * scale),
      caption: Math.round(14 * scale),
    },
  };
}
