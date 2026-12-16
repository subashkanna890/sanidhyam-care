/**
 * Sanidhyam Design Tokens
 * Shared across Next.js (/web) and React Native Expo (/mobile).
 * Colors sampled directly from the official Sanidhyam logo:
 * Primary Dark Green #13463F, Amber #F6B444, Tagline Brown #885B10.
 */

export const COMPANION_LABEL = 'Sanidhyam Companion';
export const DEFAULT_CITY = 'Thiruvananthapuram';
export const DEFAULT_CITIES = ['Thiruvananthapuram'] as const;
export const REPORT_DOMAINS = {
  com: 'sanidhyamcare.com',
  in: 'sanidhyamcare.in',
} as const;

export const brand = {
  name: 'Sanidhyam',
  malayalamName: 'സാന്നിധ്യം',
  logoTagline: 'സാന്നിധ്യം · the presence',
  tagline: 'Trusted care for your parents, right at home.',
  legalName: 'Sanidhyam [Care] Private Limited (proposed)',
  supportPhone: '[company phone]',
  sosPhone: '[company phone]',
  partnerDeskPhone: '[company phone]',
  supportEmail: '[company email]',
  placeholderEmail: 'care@sanidhyamcare.in',
  domainCom: 'sanidhyamcare.com',
  domainIn: 'sanidhyamcare.in',
  companionLabel: COMPANION_LABEL,
  defaultCity: DEFAULT_CITY,
  currency: 'INR',
  currencySymbol: '₹',
  timezone: 'Asia/Kolkata',
} as const;

export const colors = {
  // Primary: Dark Green (#13463F at 700, full 50-950 ramp)
  primary: {
    50: '#F1F7F6',
    100: '#DCECE9',
    200: '#B8D9D3',
    300: '#8ABDB5',
    400: '#5A9D93',
    500: '#357E74',
    600: '#216158',
    700: '#13463F', // Core Brand Dark Green (10.6:1 on white)
    800: '#0E3832',
    900: '#0A2B26',
    950: '#051715',
  },
  // Secondary / Accent: Logo Amber Gold (#F6B444 at 400, Tagline Brown #885B10 at 800)
  secondary: {
    50: '#FFFBEB',
    100: '#FEF0C7',
    200: '#FDE08B',
    300: '#FBC95E',
    400: '#F6B444', // Core Brand Amber (11.1:1 on black)
    500: '#E59A1F',
    600: '#C47B10',
    700: '#9A5D0A', // WCAG AA on light backgrounds
    800: '#885B10', // Sampled logo tagline brown
    900: '#643B08',
  },
  // Neutral Scale (50-950)
  neutral: {
    0: '#FFFFFF',
    50: '#F8FAFC',
    100: '#F1F5F9',
    200: '#E2E8F0',
    300: '#CBD5E1',
    400: '#94A3B8',
    500: '#64748B',
    600: '#475569',
    700: '#334155',
    800: '#1E293B',
    900: '#0F172A',
    950: '#060A09',
  },
  // Semantic tokens
  success: {
    light: '#ECFDF5',
    main: '#15803D',
    dark: '#14532D',
    border: '#86EFAC',
  },
  warning: {
    light: '#FFFBEB',
    main: '#9A5D0A',
    dark: '#643B08',
    border: '#FDE08B',
  },
  danger: {
    light: '#FEF2F2',
    main: '#B91C1C',
    dark: '#7F1D1D',
    border: '#FCA5A5',
  },
  info: {
    light: '#F1F7F6',
    main: '#13463F',
    dark: '#0A2B26',
    border: '#B8D9D3',
  },
} as const;

export const themes = {
  light: {
    background: '#FFFFFF',
    backgroundSubtle: '#F8FAFC',
    backgroundEditorialDark: '#000000',
    surface: '#FFFFFF',
    surfaceElevated: '#F1F5F9',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#64748B',
    textOnPrimary: '#FFFFFF',
    textOnDark: '#F8FAFC',
    border: '#E2E8F0',
    borderStrong: '#CBD5E1',
    focusRing: '#13463F',
  },
  dark: {
    background: '#050C0B',
    backgroundSubtle: '#0A1715',
    backgroundEditorialDark: '#000000',
    surface: '#0C1E1B',
    surfaceElevated: '#132C28',
    textPrimary: '#F8FAFC',
    textSecondary: '#CBD5E1',
    textMuted: '#94A3B8',
    textOnPrimary: '#FFFFFF',
    textOnDark: '#FFFFFF',
    border: '#1A3A35',
    borderStrong: '#28524C',
    focusRing: '#F6B444',
  },
  highContrast: {
    background: '#FFFFFF',
    backgroundSubtle: '#F1F5F9',
    backgroundEditorialDark: '#000000',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    textPrimary: '#000000',
    textSecondary: '#111827',
    textMuted: '#1E293B',
    textOnPrimary: '#FFFFFF',
    textOnDark: '#FFFFFF',
    border: '#0F172A',
    borderStrong: '#000000',
    focusRing: '#000000',
  },
} as const;

export const typography = {
  fonts: {
    display: '"Plus Jakarta Sans", "Noto Sans Malayalam", system-ui, -apple-system, sans-serif',
    body: '"Inter", "Noto Sans Malayalam", system-ui, -apple-system, sans-serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  },
  scale: {
    display: { fontSize: 56, lineHeight: 1.08, letterSpacing: -0.03, fontWeight: 200 },
    h1: { fontSize: 44, lineHeight: 1.12, letterSpacing: -0.025, fontWeight: 300 },
    h2: { fontSize: 34, lineHeight: 1.18, letterSpacing: -0.02, fontWeight: 300 },
    h3: { fontSize: 26, lineHeight: 1.25, letterSpacing: -0.015, fontWeight: 400 },
    h4: { fontSize: 22, lineHeight: 1.3, letterSpacing: -0.01, fontWeight: 500 },
    h5: { fontSize: 19, lineHeight: 1.35, letterSpacing: 0, fontWeight: 600 },
    h6: { fontSize: 17, lineHeight: 1.4, letterSpacing: 0, fontWeight: 600 },
    bodyLg: { fontSize: 18, lineHeight: 1.6, letterSpacing: 0, fontWeight: 400 },
    body: { fontSize: 16, lineHeight: 1.6, letterSpacing: 0, fontWeight: 400 },
    caption: { fontSize: 14, lineHeight: 1.45, letterSpacing: 0.01, fontWeight: 500 },
  },
  largeTextMultiplier: 1.25,
} as const;

export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
  20: 80,
  24: 96,
  32: 128,
} as const;

export const radius = {
  none: 0,
  sm: 0,
  md: 0,
  lg: 0,
  xl: 0,
  pill: 9999,
} as const;

export const shadows = {
  sm: '0 1px 3px 0 rgba(15, 23, 42, 0.06), 0 1px 2px -1px rgba(15, 23, 42, 0.06)',
  md: '0 8px 24px -4px rgba(15, 23, 42, 0.08), 0 2px 6px -2px rgba(15, 23, 42, 0.04)',
  lg: '0 20px 40px -8px rgba(15, 23, 42, 0.14), 0 4px 12px -4px rgba(15, 23, 42, 0.06)',
} as const;

export const borders = {
  thin: 1,
  medium: 1.5,
  thick: 2,
} as const;

export const zIndex = {
  base: 0,
  sticky: 20,
  dropdown: 30,
  drawer: 40,
  modal: 50,
  toast: 60,
  tooltip: 70,
} as const;

export const breakpoints = {
  xs: 360,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
  max: 1920,
} as const;

export const motion = {
  durations: {
    fast: 150,
    normal: 250,
    slow: 400,
  },
  easing: {
    standard: 'cubic-bezier(0.22, 1, 0.36, 1)',
    decelerate: 'cubic-bezier(0, 0, 0.2, 1)',
    accelerate: 'cubic-bezier(0.4, 0, 1, 1)',
  },
} as const;

export const accessibility = {
  minTapTargetPx: 48,
  minBodyFontPx: 16,
  focusRingWidthPx: 3,
} as const;

export const tokens = {
  brand,
  colors,
  themes,
  typography,
  spacing,
  radius,
  shadows,
  borders,
  zIndex,
  breakpoints,
  motion,
  accessibility,
} as const;

export type SanidhyamTokens = typeof tokens;
