import Link from 'next/link';
import type { Route } from 'next';
import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getDeckById } from '@mnemo/shared/api';
import { getFacultyById } from '@mnemo/shared/constants';
import { GenerateNewExamButton } from './generate-new-button';

type Props = { params: Promise<{ id: string }> };

export default async function DeckMockExamsPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const deck = await getDeckById(supabase as never, id);
  if (!deck) notFound();

  const [{ data: exams }, { data: attempts }, { count: cardCount }] = await Promise.all([
    supabase
      .from('mock_exams')
      .select('*')
      .eq('deck_id', id)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('mock_exam_attempts')
      .select('id, exam_id, score, completed_at, started_at')
      .eq('user_id', user.id)
      .order('started_at', { ascending: false }),
    supabase
      .from('cards')
      .select('*', { count: 'exact', head: true })
      .eq('deck_id', id),
  ]);

  const attemptsByExam = new Map<
    string,
    { id: string; score: number | null; completed_at: string | null }[]
  >();
  for (const a of attempts ?? []) {
    const arr = attemptsByExam.get(a.exam_id as string) ?? [];
    arr.push({
      id: a.id as string,
      score: a.score as number | null,
      completed_at: a.completed_at as string | null,
    });
    attemptsByExam.set(a.exam_id as string, arr);
  }

  const examList = exams ?? [];
  const enoughCards = (cardCount ?? 0) >= 5;

  return (
    <main className="max-w-3xl mx-auto p-8 space-y-6">
      <div className="flex items-center gap-3">
        <Link href={`/deck/${id}` as Route} className="text-sm text-blue-600 hover:underline">
          ← Retour au deck
        </Link>
      </div>

      <header className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Examens blancs</h1>
          <p className="text-sm text-gray-500 mt-1">
            {deck.name} · {examList.length} examen{examList.length !== 1 ? 's' : ''} disponible
            {examList.length !== 1 ? 's' : ''}
          </p>
        </div>
        <GenerateNewExamButton deckId={id} enoughCards={enoughCards} />
      </header>

      {examList.length === 0 ? (
        <div className="text-center py-16 bg-gray-50 border border-gray-200 rounded-xl">
          <p className="text-gray-500 mb-2">Aucun examen blanc pour ce deck.</p>
          <p className="text-sm text-gray-400">
            Clique sur « Générer un nouvel examen » pour commencer.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {examList.map((exam) => {
            const fac = getFacultyById((exam.faculty as string | null) ?? null);
            const examAttempts = attemptsByExam.get(exam.id as string) ?? [];
            const completed = examAttempts.filter((a) => a.completed_at);
            const bestScore = completed
              .map((a) => a.score ?? 0)
              .reduce((max, s) => Math.max(max, s), 0);
            const bestPct = Math.round(bestScore * 100);
            const lastCompleted = completed[0];

            return (
              <li
                key={exam.id as string}
                className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between gap-4"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">
                    {exam.title as string}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {exam.question_count as number} QCM
                    {fac ? ` · ${fac.name}` : ''}
                    {' · '}
                    {new Date(exam.created_at as string).toLocaleDateString('fr-FR')}
                  </p>
                  {completed.length > 0 ? (
                    <p className="text-xs text-gray-500 mt-1">
                      {completed.length} tentative{completed.length > 1 ? 's' : ''} · meilleur
                      score :{' '}
                      <span className="font-semibold text-gray-900">{bestPct}%</span>
                    </p>
                  ) : (
                    <p className="text-xs text-amber-600 mt-1">Pas encore passé</p>
                  )}
                </div>

                <div className="flex gap-2 shrink-0">
                  {lastCompleted ? (
                    <Link
                      href={
                        `/mock-exam/${exam.id}/result?attempt=${lastCompleted.id}` as Route
                      }
                      className="text-xs text-indigo-600 hover:text-indigo-800 border border-indigo-300 rounded-lg px-3 py-1.5 transition-colors"
                    >
                      Voir résultat
                    </Link>
                  ) : null}
                  <Link
                    href={`/mock-exam/${exam.id}` as Route}
                    className="text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg px-3 py-1.5 transition-colors"
                  >
                    {completed.length > 0 ? 'Repasser' : 'Lancer'}
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
