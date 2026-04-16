import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { PROVIDERS, callProvider } from '@/lib/ai/providers';
import { decrypt } from '@/lib/ai/crypto';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const body = await request.json();
    const { deck_id, content, provider: requestedProvider, model, card_count } = body;

    if (!deck_id || typeof deck_id !== 'string') {
      return NextResponse.json({ error: 'deck_id est requis' }, { status: 400 });
    }
    if (!content || typeof content !== 'string' || content.trim().length < 20) {
      return NextResponse.json({ error: 'Le contenu doit faire au moins 20 caractères' }, { status: 400 });
    }

    // Vérifier que le deck appartient à l'utilisateur
    const { data: deck, error: deckError } = await supabase
      .from('decks')
      .select('id')
      .eq('id', deck_id)
      .single();

    if (deckError || !deck) {
      return NextResponse.json({ error: 'Deck introuvable' }, { status: 404 });
    }

    // Résoudre le provider et la clé API
    const providerName = requestedProvider && PROVIDERS[requestedProvider]
      ? requestedProvider as string
      : 'gemini';
    const providerConfig = PROVIDERS[providerName];
    if (!providerConfig) {
      return NextResponse.json({ error: 'Provider invalide' }, { status: 400 });
    }

    let apiKey: string | null = null;

    // 1. Chercher la clé utilisateur pour ce provider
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
          console.warn(`Impossible de déchiffrer la clé ${providerName} de l'utilisateur ${user.id}`);
        }
      }
    }

    // 2. Fallback sur la clé plateforme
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
        { error: `Aucune clé API disponible pour ${providerConfig.id}. Ajoutez votre propre clé dans les paramètres.` },
        { status: 422 },
      );
    }

    // Appel IA
    const startTime = Date.now();
    const result = await callProvider(providerConfig, apiKey, content.trim(), model, card_count);
    const durationMs = Date.now() - startTime;

    // Insérer les cartes en base
    const cardsToInsert = result.cards.map((card) => ({
      deck_id,
      type: card.type,
      front: card.front,
      back: card.back,
      ai_generated: true,
      ai_verified: false,
    }));

    const { data: insertedCards, error: insertError } = await supabase
      .from('cards')
      .insert(cardsToInsert)
      .select();

    if (insertError) {
      return NextResponse.json(
        { error: `Erreur lors de l'insertion des cartes : ${insertError.message}` },
        { status: 500 },
      );
    }

    console.log(
      `[generate-cards] user=${user.id} provider=${providerName} model=${result.model} cards=${result.cards.length} duration=${durationMs}ms`,
    );

    return NextResponse.json({
      cards: insertedCards,
      provider: providerName,
      model: result.model,
      duration_ms: durationMs,
    });
  } catch (err) {
    console.error('[generate-cards] Error:', err);
    const message = err instanceof Error ? err.message : 'Erreur interne';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
