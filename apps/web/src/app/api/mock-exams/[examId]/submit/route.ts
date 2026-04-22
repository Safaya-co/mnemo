import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { scoreExam } from '@mnemo/shared/utils';
import { getFacultyById } from '@mnemo/shared/constants';
import type { MockExamChoice } from '@mnemo/shared/types';

type SubmittedAnswer = {
  question_id: string;
  selected_letters: string[];
  time_spent_seconds: number;
};

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ examId: string }> },
) {
  try {
    const { examId } = await params;
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const body = await request.json();
    const attemptId = body.attempt_id as string | undefined;
    const answers = (body.answers ?? []) as SubmittedAnswer[];

    if (!attemptId || !Array.isArray(answers)) {
      return NextResponse.json(
        { error: 'attempt_id et answers sont requis' },
        { status: 400 },
      );
    }

    // Vérifier que l'attempt appartient au user + pas déjà complétée
    const { data: attempt, error: attErr } = await supabase
      .from('mock_exam_attempts')
      .select('*')
      .eq('id', attemptId)
      .single();
    if (attErr || !attempt || attempt.user_id !== user.id || attempt.exam_id !== examId) {
      return NextResponse.json({ error: 'Tentative introuvable' }, { status: 404 });
    }
    if (attempt.completed_at) {
      return NextResponse.json({ error: 'Tentative déjà soumise' }, { status: 400 });
    }

    // Charger l'examen + questions + fac user
    const { data: exam } = await supabase
      .from('mock_exams')
      .select('faculty')
      .eq('id', examId)
      .single();

    const { data: questionsRaw, error: qErr } = await supabase
      .from('mock_exam_questions')
      .select('id, choices, subject')
      .eq('exam_id', examId);
    if (qErr || !questionsRaw) {
      return NextResponse.json(
        { error: `Erreur chargement questions : ${qErr?.message}` },
        { status: 500 },
      );
    }

    const questions = questionsRaw.map((q) => ({
      id: q.id as string,
      choices: q.choices as MockExamChoice[],
      subject: q.subject as string | null,
    }));

    const faculty = getFacultyById(exam?.faculty ?? null);
    const scoring = faculty?.scoring ?? 'all-or-nothing';

    const { score, scorePerSubject, perQuestion } = scoreExam(
      answers,
      questions,
      scoring,
    );

    // Insérer les answers
    const answerRows = answers.map((a) => {
      const per = perQuestion.find((p) => p.question_id === a.question_id);
      return {
        attempt_id: attemptId,
        question_id: a.question_id,
        selected_letters: a.selected_letters,
        is_correct: per?.is_correct ?? false,
        time_spent_seconds: a.time_spent_seconds ?? null,
      };
    });

    if (answerRows.length > 0) {
      const { error: ansErr } = await supabase
        .from('mock_exam_answers')
        .insert(answerRows);
      if (ansErr) {
        return NextResponse.json(
          { error: `Erreur insertion réponses : ${ansErr.message}` },
          { status: 500 },
        );
      }
    }

    // Update attempt
    const startedAt = new Date(attempt.started_at).getTime();
    const durationSeconds = Math.round((Date.now() - startedAt) / 1000);

    const { error: updErr } = await supabase
      .from('mock_exam_attempts')
      .update({
        completed_at: new Date().toISOString(),
        duration_seconds: durationSeconds,
        score,
        score_per_subject: scorePerSubject,
      })
      .eq('id', attemptId);
    if (updErr) {
      return NextResponse.json(
        { error: `Erreur update tentative : ${updErr.message}` },
        { status: 500 },
      );
    }

    return NextResponse.json({
      attempt_id: attemptId,
      score,
      score_per_subject: scorePerSubject,
      duration_seconds: durationSeconds,
      scoring_rule: scoring,
    });
  } catch (err) {
    console.error('[mock-exams/submit] Error:', err);
    const message = err instanceof Error ? err.message : 'Erreur interne';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
