import Link from 'next/link';
import type { Route } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getUser } from '@mnemo/shared/api';
import { DAILY_GOAL_DEFAULT, FSRS_DEFAULTS } from '@mnemo/shared/constants';
import { ApiKeysManager } from './api-keys-manager';
import { DailyGoalSetting } from './daily-goal-setting';
import { RetentionSetting } from './retention-setting';
import { SubscriptionSection } from './subscription-section';
import { FacultySetting } from './faculty-setting';

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const profile = await getUser(supabase as never, user.id).catch(() => null);
  const dailyGoal = profile?.daily_goal ?? DAILY_GOAL_DEFAULT;

  const fsrsParams = profile?.fsrs_params ?? null;
  const retention =
    typeof fsrsParams?.['target_retention'] === 'number'
      ? (fsrsParams['target_retention'] as number)
      : FSRS_DEFAULTS.TARGET_RETENTION;

  const { data: isProRaw } = await supabase.rpc('is_pro_user', {
    p_user_id: user.id,
  });
  const isPro = Boolean(isProRaw);

  return (
    <div className="max-w-3xl mx-auto p-8 space-y-10">
      <div className="flex items-center gap-3">
        <Link href={'/dashboard' as Route} className="text-sm text-blue-600 hover:underline">
          ← Mes decks
        </Link>
      </div>

      <h1 className="text-2xl font-bold">Paramètres</h1>

      <section>
        <h2 className="text-lg font-semibold mb-2">Abonnement</h2>
        <p className="text-sm text-gray-500 mb-5">
          Gérer ton plan, la carte de paiement et les factures via le portail Stripe.
        </p>
        <SubscriptionSection isPro={isPro} />
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Faculté</h2>
        <p className="text-sm text-gray-500 mb-5">
          Ta fac détermine le barème des examens blancs générés (MCC spécifique par fac).
        </p>
        <FacultySetting userId={user.id} initialFaculty={profile?.faculty ?? null} />
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Objectif quotidien</h2>
        <p className="text-sm text-gray-500 mb-5">
          Choisis combien de cartes tu veux réviser chaque jour. Ton objectif s&apos;affiche
          sur le dashboard pour garder le rythme.
        </p>
        <DailyGoalSetting userId={user.id} initialGoal={dailyGoal} />
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Rétention cible</h2>
        <p className="text-sm text-gray-500 mb-5">
          Plus le pourcentage est élevé, plus FSRS te montrera souvent les cartes pour
          maintenir ta mémoire. 90% est le défaut recommandé.
        </p>
        <RetentionSetting
          userId={user.id}
          initialRetention={retention}
          initialFsrsParams={fsrsParams}
          isPro={isPro}
        />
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
