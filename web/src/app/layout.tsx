import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { ThemeAccessibilityProvider } from '@/components/providers/ThemeAccessibilityProvider';
import { ToastProvider } from '@/components/ui/Feedback';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { SmoothScrollProvider } from '@/components/providers/SmoothScrollProvider';

const plusJakartaSans = localFont({
  src: [
    { path: './fonts/plus-jakarta-sans-latin-200-normal.woff2', weight: '200', style: 'normal' },
    { path: './fonts/plus-jakarta-sans-latin-300-normal.woff2', weight: '300', style: 'normal' },
    { path: './fonts/plus-jakarta-sans-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/plus-jakarta-sans-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/plus-jakarta-sans-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/plus-jakarta-sans-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-display',
  display: 'swap',
});

const inter = localFont({
  src: [
    { path: './fonts/inter-latin-300-normal.woff2', weight: '300', style: 'normal' },
    { path: './fonts/inter-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/inter-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/inter-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/inter-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-body',
  display: 'swap',
});

const notoMalayalam = localFont({
  src: [
    { path: './fonts/noto-sans-malayalam-malayalam-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/noto-sans-malayalam-malayalam-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/noto-sans-malayalam-malayalam-600-normal.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-malayalam',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: 'Sanidhyam — Trusted Care for Your Parents, Right at Home',
  description:
    'സാന്നിധ്യം · the presence — Senior home care in Thiruvananthapuram with police-verified, trained Sanidhyam Companions, geofenced visits, and nurse-supervised weekly care reports.',
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/brand/sanidhyam-icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/brand/favicon-32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: [{ url: '/brand/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: 'Sanidhyam — Trusted Care for Your Parents, Right at Home',
    description: 'സാന്നിധ്യം · the presence — Verified senior companionship and home nursing in Thiruvananthapuram.',
    siteName: 'Sanidhyam',
    images: [{ url: '/brand/og-image.png', width: 1200, height: 630, alt: 'Sanidhyam logo' }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sanidhyam — Trusted Care for Your Parents, Right at Home',
    description: 'സാന്നിധ്യം · the presence — Verified senior home care across India.',
    images: ['/brand/og-image.png'],
  },
};

const themeInitScript = `
(function() {
  try {
    var root = document.documentElement;
    var theme = localStorage.getItem('sanidhyam-theme') || 'light';
    var largeText = localStorage.getItem('sanidhyam-large-text') === 'true';
    var highContrast = localStorage.getItem('sanidhyam-high-contrast') === 'true';
    root.setAttribute('data-theme', highContrast ? 'light' : theme);
    root.setAttribute('data-contrast', highContrast ? 'high' : 'normal');
    root.setAttribute('data-large-text', largeText ? 'true' : 'false');
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${inter.variable} ${notoMalayalam.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-bg text-text-primary antialiased" suppressHydrationWarning>
        <ThemeAccessibilityProvider>
          <ToastProvider>
            <AuthProvider>
              <SmoothScrollProvider>{children}</SmoothScrollProvider>
            </AuthProvider>
          </ToastProvider>
        </ThemeAccessibilityProvider>
      </body>
    </html>
  );
}
