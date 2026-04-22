import Link from 'next/link';
import type { Route } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getMockExam, getMockExamAttempt } from '@mnemo/shared/api';
import { getFacultyById } from '@mnemo/shared/constants';
import type { MockExamChoice } from '@mnemo/shared/types';

type Props = {
  params: Promise<{ examId: string }>;
  searchParams: Promise<{ attempt?: string }>;
};

const SCORING_LABEL: Record<string, string> = {
  'all-or-nothing': 'Tout ou rien (0 ou 1 pt par QCM)',
  'partial-no-penalty': 'Points partiels (pas de malus)',
  'partial-with-penalty': 'Points partiels avec malus (-0.5 par mauvaise coche)',
};

export default async function MockExamResultPage({ params, searchParams }: Props) {
  const { examId } = await params;
  const { attempt: attemptId } = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  if (!attemptId) {
    redirect(`/mock-exam/${examId}`);
  }

  const [exam, attempt] = await Promise.all([
    getMockExam(supabase as never, examId),
    getMockExamAttempt(supabase as never, attemptId),
  ]);

  if (!exam || !attempt || attempt.user_id !== user.id) {
    return (
      <main className="max-w-3xl mx-auto p-8">
        <p className="text-gray-500">Résultat introuvable.</p>
      </main>
    );
  }

  const faculty = getFacultyById(exam.faculty);
  const score = attempt.score ?? 0;
  const scorePct = Math.round(score * 100);
  const scorePerSubject = attempt.score_per_subject ?? {};

  // Récupérer les réponses pour afficher la correction
  const { data: answers } = await supabase
    .from('mock_exam_answers')
    .select('*')
    .eq('attempt_id', attemptId);
  const answersByQ = new Map((answers ?? []).map((a) => [a.question_id, a]));

  const scoreColor =
    scorePct >= 70 ? 'text-green-600' : scorePct >= 50 ? 'text-orange-500' : 'text-red-600';

  return (
    <main className="max-w-3xl mx-auto p-8 space-y-8">
      <div>
        <Link
          href={`/deck/${exam.deck_id}` as Route}
          className="text-sm text-indigo-600 hover:underline"
        >
          ← Retour au deck
        </Link>
      </div>

      <header className="text-center bg-white border border-gray-200 rounded-2xl p-8">
        <p className="text-xs font-semibold text-indigo-500 uppercase tracking-wider mb-2">
          Résultat
        </p>
        <h1 className="text-2xl font-bold text-gray-900 mb-1">{exam.title}</h1>
        {faculty ? (
          <p className="text-sm text-gray-500 mb-6">
            {faculty.name} · {SCORING_LABEL[faculty.scoring] ?? ''}
          </p>
        ) : null}

        <div className={`text-6xl font-bold mb-2 ${scoreColor}`}>{scorePct}%</div>
        <p className="text-sm text-gray-500">
          {attempt.duration_seconds
            ? `Temps total : ${Math.floor(attempt.duration_seconds / 60)} min ${
                attempt.duration_seconds % 60
              }s`
            : null}
        </p>
      </header>

      {/* Score par matière */}
      {Object.keys(scorePerSubject).length > 0 ? (
        <section className="bg-white border border-gray-200 rounded-2xl p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-4">
            Performance par matière
          </h2>
          <ul className="space-y-3">
            {Object.entries(scorePerSubject)
              .sort(([, a], [, b]) => b - a)
              .map(([subject, ratio]) => {
                const pct = Math.round(ratio * 100);
                return (
                  <li key={subject}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-gray-700">{subject}</span>
                      <span className="font-semibold text-gray-900">{pct}%</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${
                          pct >= 70
                            ? 'bg-green-500'
                            : pct >= 50
                              ? 'bg-orange-400'
                              : 'bg-red-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
          </ul>
        </section>
      ) : null}

      {/* Correction détaillée */}
      <section className="bg-white border border-gray-200 rounded-2xl p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4">
          Correction ({exam.questions.length} questions)
        </h2>
        <ol className="space-y-5">
          {exam.questions.map((q, i) => {
            const ans = answersByQ.get(q.id);
            const selected: string[] = Array.isArray(ans?.selected_letters)
              ? (ans!.selected_letters as string[])
              : [];
            const correctLetters = (q.choices as MockExamChoice[])
              .filter((c) => c.correct)
              .map((c) => c.letter);
            const isCorrect = Boolean(ans?.is_correct);

            return (
              <li key={q.id} className="border-t border-gray-100 pt-4 first:border-t-0 first:pt-0">
                <div className="flex items-start gap-3">
                  <span
                    className={`shrink-0 mt-0.5 text-sm font-semibold ${
                      isCorrect ? 'text-green-600' : 'text-red-600'
                    }`}
                  >
                    {isCorrect ? '✓' : '✗'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-500 mb-1">
                      Q{i + 1}
                      {q.subject ? ` · ${q.subject}` : ''}
                    </p>
                    <p className="text-sm font-medium text-gray-900 mb-2">{q.stem}</p>
                    <p className="text-xs text-gray-500 mb-1">
                      Tes réponses :{' '}
                      <span className="font-semibold text-gray-700">
                        {selected.length > 0 ? selected.join(', ') : '—'}
                      </span>
                    </p>
                    <p className="text-xs text-gray-500 mb-2">
                      Bonnes réponses :{' '}
                      <span className="font-semibold text-green-700">
                        {correctLetters.join(', ') || '—'}
                      </span>
                    </p>
                    {q.explanation ? (
                      <p className="text-xs text-gray-600 bg-gray-50 rounded-lg px-3 py-2 mt-2">
                        {q.explanation}
                      </p>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="flex gap-3">
        <Link
          href={`/deck/${exam.deck_id}` as Route}
          className="flex-1 text-center text-sm font-semibold text-indigo-600 hover:text-indigo-800 border border-indigo-300 rounded-xl py-3 transition-colors"
        >
          Retour au deck
        </Link>
        <Link
          href={'/mock-exams' as Route}
          className="flex-1 text-center text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl py-3 transition-colors"
        >
          Mes examens
        </Link>
      </div>
    </main>
  );
}
