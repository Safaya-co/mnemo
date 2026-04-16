import type { Metadata } from 'next';
import { PostHogProvider, PostHogPageView } from '@/components/posthog-provider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Mnemo — Révision intelligente',
  description: 'Révisez efficacement avec la répétition espacée et l\'IA. Pour les étudiants en médecine et PASS.',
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
