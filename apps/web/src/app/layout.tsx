import type { Metadata } from 'next';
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
      <body>{children}</body>
    </html>
  );
}
