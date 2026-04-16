import Link from 'next/link';
import type { Route } from 'next';
import { ApiKeysManager } from './api-keys-manager';

export default function SettingsPage() {
  return (
    <div className="max-w-3xl mx-auto p-8">
      <div className="flex items-center gap-3 mb-6">
        <Link href={'/dashboard' as Route} className="text-sm text-blue-600 hover:underline">
          ← Mes decks
        </Link>
      </div>

      <h1 className="text-2xl font-bold mb-8">Paramètres</h1>

      <section>
        <h2 className="text-lg font-semibold mb-2">Clés API — Fournisseurs IA</h2>
        <p className="text-sm text-gray-500 mb-6">
          Connectez votre propre abonnement à un fournisseur IA pour générer des flashcards.
          Si aucune clé n'est configurée, la clé par défaut de la plateforme sera utilisée (si disponible).
        </p>
        <ApiKeysManager />
      </section>
    </div>
  );
}
