import type { Metadata, Viewport } from 'next';
import { Anton, Inter, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { AppProviders } from '@/components/providers/AppProviders';
import { publicData } from '@/lib/api/server';
import type { PublicSettings } from '@/types/domain';
import { SITE_URL } from '@/lib/api/config';
import './globals.css';

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-sans',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-display',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-mono',
  display: 'swap',
});

const anton = Anton({
  subsets: ['latin', 'vietnamese'],
  weight: '400',
  variable: '--font-poster',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Trần Ngọc Minh — Full-stack Web Developer',
    template: '%s — Trần Ngọc Minh',
  },
  description:
    'Personal portfolio, technical case studies, capabilities, and web development services by Trần Ngọc Minh — Full-stack Web Developer.',
  alternates: {
    canonical: '/',
    languages: {
      en: '/',
      vi: '/?lang=vi',
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    alternateLocale: ['vi_VN'],
    url: SITE_URL,
    siteName: 'Trần Ngọc Minh',
    title: 'Trần Ngọc Minh — Full-stack Web Developer',
    description:
      'Full-stack Web Developer building structured Next.js, TypeScript, Express.js, and MySQL web products.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Trần Ngọc Minh — Full-stack Web Developer',
    description:
      'Full-stack Web Developer — Case Studies, Technical Stack, and Web Services.',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
  ],
};

// Prevents flash of wrong theme (FOUC) before React hydration
const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('tnm_theme');
    var theme = (stored === 'dark' || stored === 'light') ? stored : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    var lang = localStorage.getItem('tnm_locale');
    if (lang === 'vi' || lang === 'en') {
      document.documentElement.lang = lang;
    }
  } catch (e) {}
})();
`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await publicData<PublicSettings>('/settings');
  const personJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Trần Ngọc Minh',
    jobTitle: 'Full-stack Web Developer',
    url: SITE_URL,
    knowsLanguage: ['English', 'Vietnamese'],
  };

  return (
    <html
      lang={settings?.defaultLocale ?? "en"}
      suppressHydrationWarning
      className={`${inter.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} ${anton.variable}`}
    >
      <head>
        <link rel="icon" href="/favicon.ico" sizes="64x64" type="image/x-icon" />
        {settings?.faviconUrl && <link rel="icon" href={settings.faviconUrl} />}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
      </head>
      <body className="min-h-screen bg-bg-primary text-fg-primary antialiased">
        <AppProviders settings={settings}>{children}</AppProviders>
      </body>
    </html>
  );
}
