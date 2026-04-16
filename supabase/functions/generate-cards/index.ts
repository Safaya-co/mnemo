// Edge Function: generate-cards
// Génère des flashcards à partir de texte via un provider IA (Gemini, OpenAI, Mistral).
// Supporte les clés API utilisateurs (BYOK) avec fallback sur la clé plateforme.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, corsResponse, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { decrypt } from '../_shared/crypto.ts';
import { PROVIDERS, callProvider } from '../_shared/providers.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return corsResponse();

  try {
    // --- Auth ---
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return errorResponse('Authorization header manquant', 401);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return errorResponse('Non authentifié', 401);

    // --- Body ---
    const body = await req.json();
    const { deck_id, content, provider: requestedProvider, model, card_count } = body;

    if (!deck_id || typeof deck_id !== 'string') {
      return errorResponse('deck_id est requis');
    }
    if (!content || typeof content !== 'string' || content.trim().length < 20) {
      return errorResponse('Le contenu doit faire au moins 20 caractères');
    }

    // --- Vérifier que le deck appartient à l'utilisateur ---
    const { data: deck, error: deckError } = await supabase
      .from('decks')
      .select('id')
      .eq('id', deck_id)
      .single();

    if (deckError || !deck) return errorResponse('Deck introuvable', 404);

    // --- Résoudre le provider et la clé API ---
    const providerName = requestedProvider && PROVIDERS[requestedProvider]
      ? requestedProvider
      : 'gemini';
    const providerConfig = PROVIDERS[providerName];

    let apiKey: string | null = null;

    // 1. Chercher la clé utilisateur pour ce provider
    const encryptionSecret = Deno.env.get('API_KEY_ENCRYPTION_SECRET');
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
          // Clé corrompue — on fallback sur la clé plateforme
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
      apiKey = Deno.env.get(envKeyMap[providerName]) ?? null;
    }

    if (!apiKey) {
      return errorResponse(
        `Aucune clé API disponible pour ${providerConfig.id}. Ajoutez votre propre clé dans les paramètres.`,
        422,
      );
    }

    // --- Appel IA ---
    const startTime = Date.now();
    const result = await callProvider(providerConfig, apiKey, content.trim(), model, card_count);
    const durationMs = Date.now() - startTime;

    // --- Insérer les cartes en base ---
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
      return errorResponse(`Erreur lors de l'insertion des cartes : ${insertError.message}`, 500);
    }

    // --- Log ---
    console.log(
      `[generate-cards] user=${user.id} provider=${providerName} model=${result.model} cards=${result.cards.length} duration=${durationMs}ms`,
    );

    return jsonResponse({
      cards: insertedCards,
      provider: providerName,
      model: result.model,
      duration_ms: durationMs,
    });
  } catch (err) {
    console.error('[generate-cards] Error:', err);
    const message = err instanceof Error ? err.message : 'Erreur interne';
    return errorResponse(message, 500);
  }
});
