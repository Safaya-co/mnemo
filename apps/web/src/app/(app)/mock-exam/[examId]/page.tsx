import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getMockExam } from '@mnemo/shared/api';
import { getFacultyById } from '@mnemo/shared/constants';
import { MockExamSession } from './mock-exam-session';

type Props = { params: Promise<{ examId: string }> };

export default async function MockExamPage({ params }: Props) {
  const { examId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const exam = await getMockExam(supabase as never, examId);
  if (!exam || exam.user_id !== user.id) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 text-lg mb-4">Examen introuvable.</p>
          <a href="/dashboard" className="text-indigo-600 hover:underline text-sm">
            ← Retour au dashboard
          </a>
        </div>
      </main>
    );
  }

  if (exam.questions.length === 0) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-gray-500 text-lg">Aucune question dans cet examen.</p>
      </main>
    );
  }

  const faculty = getFacultyById(exam.faculty);

  // Pas de création d'attempt ici — elle sera créée au clic « Commencer »
  // pour éviter de démarrer le timer sans confirmation explicite.
  return (
    <MockExamSession
      exam={exam}
      userId={user.id}
      facultyName={faculty?.name ?? null}
    />
  );
}
