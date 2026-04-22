import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getUser, getCardsByDeck, getDeckById } from '@mnemo/shared/api';
import { MOCK_EXAM_DEFAULTS } from '@mnemo/shared/constants';

const GEMINI_PROXY_URL = process.env['GEMINI_PROXY_URL'] ?? 'http://localhost:8100';

type GeneratedQuestion = {
  stem: string;
  choices: { letter: string; text: string; correct: boolean }[];
  subject: string | null;
  explanation: string | null;
};

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const body = await request.json();
    const deckId = body.deck_id as string | undefined;
    const questionCount = Math.min(
      Math.max(parseInt(body.question_count ?? MOCK_EXAM_DEFAULTS.QUESTION_COUNT, 10), 5),
      30,
    );

    if (!deckId) {
      return NextResponse.json({ error: 'deck_id est requis' }, { status: 400 });
    }

    // Gate Pro
    const { data: isProRaw } = await supabase.rpc('is_pro_user', { p_user_id: user.id });
    if (!isProRaw) {
      return NextResponse.json(
        { error: 'Les examens blancs sont réservés au compte Pro.', code: 'PRO_REQUIRED' },
        { status: 402 },
      );
    }

    // Deck + cartes
    const [deck, cards, profile] = await Promise.all([
      getDeckById(supabase as never, deckId),
      getCardsByDeck(supabase as never, deckId),
      getUser(supabase as never, user.id).catch(() => null),
    ]);

    if (!deck) {
      return NextResponse.json({ error: 'Deck introuvable' }, { status: 404 });
    }
    if (cards.length < 5) {
      return NextResponse.json(
        { error: 'Il faut au moins 5 cartes dans le deck pour générer un examen.' },
        { status: 400 },
      );
    }

    // Contenu source : concaténation des cartes (front + back)
    const content = cards
      .map((c, i) => `${i + 1}. Q: ${c.front}\n   R: ${c.back}`)
      .join('\n\n')
      .slice(0, 30_000); // borne protectrice

    // Appel proxy Python
    const proxyRes = await fetch(`${GEMINI_PROXY_URL}/generate-mock-exam`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, question_count: questionCount }),
    });

    if (!proxyRes.ok) {
      const err = await proxyRes.json().catch(() => ({ detail: proxyRes.statusText }));
      return NextResponse.json(
        { error: `Erreur génération : ${err.detail ?? proxyRes.statusText}` },
        { status: 502 },
      );
    }

    const proxyData = (await proxyRes.json()) as {
      questions: GeneratedQuestion[];
      model: string;
    };

    if (!proxyData.questions?.length) {
      return NextResponse.json(
        { error: 'Aucune question générée.' },
        { status: 502 },
      );
    }

    // Création de l'examen + questions
    const { data: examRow, error: examErr } = await supabase
      .from('mock_exams')
      .insert({
        user_id: user.id,
        deck_id: deckId,
        faculty: profile?.faculty ?? null,
        title: `${deck.name} — Examen blanc`,
        question_count: proxyData.questions.length,
        time_per_question_seconds: MOCK_EXAM_DEFAULTS.TIME_PER_QUESTION_SECONDS,
      })
      .select()
      .single();

    if (examErr || !examRow) {
      return NextResponse.json(
        { error: `Erreur création examen : ${examErr?.message}` },
        { status: 500 },
      );
    }

    const questionRows = proxyData.questions.map((q, i) => ({
      exam_id: examRow.id,
      position: i + 1,
      stem: q.stem,
      choices: q.choices,
      subject: q.subject,
      explanation: q.explanation,
    }));

    const { error: qErr } = await supabase.from('mock_exam_questions').insert(questionRows);
    if (qErr) {
      await supabase.from('mock_exams').delete().eq('id', examRow.id);
      return NextResponse.json(
        { error: `Erreur insertion questions : ${qErr.message}` },
        { status: 500 },
      );
    }

    return NextResponse.json({ exam_id: examRow.id, question_count: questionRows.length });
  } catch (err) {
    console.error('[mock-exams/generate] Error:', err);
    const message = err instanceof Error ? err.message : 'Erreur interne';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
