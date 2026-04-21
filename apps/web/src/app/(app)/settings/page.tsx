import Link from 'next/link';
import type { Route } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getUser } from '@mnemo/shared/api';
import { DAILY_GOAL_DEFAULT } from '@mnemo/shared/constants';
import { ApiKeysManager } from './api-keys-manager';
import { DailyGoalSetting } from './daily-goal-setting';

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const profile = await getUser(supabase as never, user.id).catch(() => null);
  const dailyGoal = profile?.daily_goal ?? DAILY_GOAL_DEFAULT;

  return (
    <div className="max-w-3xl mx-auto p-8 space-y-10">
      <div className="flex items-center gap-3">
        <Link href={'/dashboard' as Route} className="text-sm text-blue-600 hover:underline">
          ← Mes decks
        </Link>
      </div>

      <h1 className="text-2xl font-bold">Paramètres</h1>

      <section>
        <h2 className="text-lg font-semibold mb-2">Objectif quotidien</h2>
        <p className="text-sm text-gray-500 mb-5">
          Choisis combien de cartes tu veux réviser chaque jour. Ton objectif s&apos;affiche
          sur le dashboard pour garder le rythme.
        </p>
        <DailyGoalSetting userId={user.id} initialGoal={dailyGoal} />
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Clés API — Fournisseurs IA</h2>
        <p className="text-sm text-gray-500 mb-6">
          Connecte ta propre clé à un fournisseur IA pour générer des flashcards.
          Si aucune clé n&apos;est configurée, la clé par défaut de la plateforme sera utilisée
          (si disponible).
        </p>
        <ApiKeysManager />
      </section>
    </div>
  );
}
