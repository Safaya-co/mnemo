import Link from 'next/link';
import type { Route } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { listMockExams } from '@mnemo/shared/api';
import { getFacultyById } from '@mnemo/shared/constants';

export default async function MockExamsHistoryPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const exams = await listMockExams(supabase as never, user.id);

  // Charger toutes les tentatives du user
  const { data: attempts } = await supabase
    .from('mock_exam_attempts')
    .select('*')
    .eq('user_id', user.id)
    .order('started_at', { ascending: false });

  const attemptsByExam = new Map<string, { score: number | null; completed_at: string | null; id: string }[]>();
  for (const a of attempts ?? []) {
    const arr = attemptsByExam.get(a.exam_id as string) ?? [];
    arr.push({
      id: a.id as string,
      score: a.score as number | null,
      completed_at: a.completed_at as string | null,
    });
    attemptsByExam.set(a.exam_id as string, arr);
  }

  return (
    <main className="max-w-4xl mx-auto p-8 space-y-6">
      <div className="flex items-center gap-3">
        <Link href={'/dashboard' as Route} className="text-sm text-blue-600 hover:underline">
          ← Mes decks
        </Link>
      </div>

      <h1 className="text-2xl font-bold">Mes examens blancs</h1>

      {exams.length === 0 ? (
        <div className="text-center py-16 bg-gray-50 border border-gray-200 rounded-xl">
          <p className="text-gray-500 mb-2">Aucun examen blanc généré pour le moment.</p>
          <p className="text-sm text-gray-400">
            Lance un examen depuis la page d&apos;un deck.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {exams.map((exam) => {
            const fac = getFacultyById(exam.faculty);
            const examAttempts = attemptsByExam.get(exam.id) ?? [];
            const bestScore = examAttempts
              .map((a) => a.score ?? 0)
              .reduce((max, s) => Math.max(max, s), 0);
            const bestPct = Math.round(bestScore * 100);
            const completedCount = examAttempts.filter((a) => a.completed_at).length;

            return (
              <li
                key={exam.id}
                className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between gap-4"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{exam.title}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {exam.question_count} QCM
                    {fac ? ` · ${fac.name}` : ''}
                    {' · '}
                    {new Date(exam.created_at).toLocaleDateString('fr-FR')}
                  </p>
                  {completedCount > 0 ? (
                    <p className="text-xs text-gray-500 mt-1">
                      {completedCount} tentative{completedCount > 1 ? 's' : ''} · meilleur score :{' '}
                      <span className="font-semibold text-gray-900">{bestPct}%</span>
                    </p>
                  ) : (
                    <p className="text-xs text-amber-600 mt-1">Pas encore passé</p>
                  )}
                </div>

                <div className="flex gap-2 shrink-0">
                  {examAttempts.find((a) => a.completed_at) ? (
                    <Link
                      href={
                        `/mock-exam/${exam.id}/result?attempt=${
                          examAttempts.find((a) => a.completed_at)!.id
                        }` as Route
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
                    Repasser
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
