import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { PROVIDERS } from '@/lib/ai/providers';
import { explainCard } from '@/lib/ai/explain';
import { decrypt } from '@/lib/ai/crypto';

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
    const cardId = body.card_id as string | undefined;
    const requestedProvider = body.provider as string | undefined;

    if (!cardId || typeof cardId !== 'string') {
      return NextResponse.json({ error: 'card_id est requis' }, { status: 400 });
    }

    // Récupérer la carte + vérifier que l'user y a accès
    const { data: card, error: cardError } = await supabase
      .from('cards')
      .select('id, front, back, source_text, source_page, decks!inner(user_id)')
      .eq('id', cardId)
      .single();

    if (cardError || !card) {
      return NextResponse.json({ error: 'Carte introuvable' }, { status: 404 });
    }

    const cardData = card as unknown as {
      id: string;
      front: string;
      back: string;
      source_text: string | null;
      source_page: number | null;
      decks: { user_id: string };
    };

    if (cardData.decks.user_id !== user.id) {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
    }

    // Gate Pro-only
    const { data: isProRaw } = await supabase.rpc('is_pro_user', {
      p_user_id: user.id,
    });
    const isPro = Boolean(isProRaw);

    if (!isPro) {
      return NextResponse.json(
        {
          error: 'Le tuteur « Pourquoi ? » est une feature Pro.',
          code: 'PRO_REQUIRED',
        },
        { status: 402 },
      );
    }

    // Résoudre provider + clé
    const providerName =
      requestedProvider && PROVIDERS[requestedProvider]
        ? requestedProvider
        : 'gemini';
    const providerConfig = PROVIDERS[providerName];
    if (!providerConfig) {
      return NextResponse.json({ error: 'Provider invalide' }, { status: 400 });
    }

    let apiKey: string | null = null;
    const encryptionSecret = process.env['API_KEY_ENCRYPTION_SECRET'];

    if (encryptionSecret) {
      const { data: userKey } = await supabase
        .from('user_api_keys')
        .select('encrypted_key')
        .eq('user_id', user.id)
        .eq('provider', providerName)
        .single();

      if (userKey?.encrypted_key) {
        try {
          apiKey = await decrypt(userKey.encrypted_key, encryptionSecret);
        } catch {
          console.warn(`[explain] Impossible de déchiffrer clé ${providerName}`);
        }
      }
    }

    if (!apiKey) {
      const envKeyMap: Record<string, string> = {
        gemini: 'GEMINI_API_KEY',
        openai: 'OPENAI_API_KEY',
        mistral: 'MISTRAL_API_KEY',
      };
      const envKey = envKeyMap[providerName];
      apiKey = envKey ? (process.env[envKey] ?? null) : null;
    }

    if (!apiKey) {
      return NextResponse.json(
        { error: `Aucune clé API disponible pour ${providerName}` },
        { status: 422 },
      );
    }

    const startTime = Date.now();
    const result = await explainCard(
      providerConfig,
      apiKey,
      {
        front: cardData.front,
        back: cardData.back,
        ...(cardData.source_text ? { source_text: cardData.source_text } : {}),
      },
    );
    const durationMs = Date.now() - startTime;

    console.warn(
      `[explain] user=${user.id} card=${cardId} provider=${providerName} model=${result.model} duration=${durationMs}ms`,
    );

    return NextResponse.json({
      explanation: result.explanation,
      source_text: cardData.source_text,
      source_page: cardData.source_page,
      provider: providerName,
      model: result.model,
      duration_ms: durationMs,
    });
  } catch (err) {
    console.error('[explain] Error:', err);
    const message = err instanceof Error ? err.message : 'Erreur interne';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
