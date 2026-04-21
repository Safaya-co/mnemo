import type { Metadata } from 'next';
import { PostHogProvider, PostHogPageView } from '@/components/posthog-provider';
import './globals.css';

const siteUrl = process.env['NEXT_PUBLIC_SITE_URL'] ?? 'https://mnemo.app';
const title = 'Mnemo — Révise moins, retiens plus';
const description =
  'App de révision par répétition espacée FSRS v6 et IA. Transforme tes cours en flashcards et planifie tes révisions au bon moment. Pour les étudiants PASS et médecine.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: title,
    template: '%s · Mnemo',
  },
  description,
  applicationName: 'Mnemo',
  keywords: [
    'répétition espacée',
    'FSRS',
    'flashcards',
    'révision',
    'PASS',
    'médecine',
    'IA',
    'Anki alternative',
  ],
  authors: [{ name: 'Mnemo' }],
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    url: siteUrl,
    title,
    description,
    siteName: 'Mnemo',
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
  },
  alternates: {
    canonical: siteUrl,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body>
        <PostHogProvider>
          <PostHogPageView />
          {children}
        </PostHogProvider>
      </body>
    </html>
  );
}
