import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { PROVIDERS, callProvider } from '@/lib/ai/providers';
import { decrypt } from '@/lib/ai/crypto';
import { FREEMIUM_LIMITS } from '@mnemo/shared/constants';
import { execFileSync } from 'child_process';
import { resolve } from 'path';

const MAX_PDF_SIZE = 10 * 1024 * 1024; // 10 Mo

/**
 * Extrait le texte d'un Buffer PDF.
 * Lance un sous-processus Node.js pour éviter toute interférence de Turbopack
 * avec pdfjs-dist et son worker file.
 */
async function extractTextFromPDF(buffer: Buffer): Promise<string> {
  const scriptPath = resolve(process.cwd(), 'scripts', 'extract-pdf.mjs');
  const base64 = buffer.toString('base64');

  const text = execFileSync('node', [scriptPath], {
    input: base64,
    encoding: 'utf-8',
    maxBuffer: 50 * 1024 * 1024, // 50 Mo output max
    timeout: 30_000, // 30s max
  });

  return text;
}

/**
 * Parse le body de la requête : JSON (texte) ou FormData (PDF + texte).
 */
async function parseRequestBody(request: NextRequest): Promise<{
  deck_id: string;
  content: string;
  provider?: string;
  model?: string;
  card_count?: number;
}> {
  const contentType = request.headers.get('content-type') ?? '';

  if (contentType.includes('multipart/form-data')) {
    const formData = await request.formData();
    const deckId = formData.get('deck_id') as string | null;
    const provider = formData.get('provider') as string | null;
    const model = formData.get('model') as string | null;
    const cardCountStr = formData.get('card_count') as string | null;
    const textContent = formData.get('content') as string | null;
    const file = formData.get('file') as File | null;

    if (!deckId) throw new Error('deck_id est requis');

    let content = textContent?.trim() ?? '';

    if (file) {
      if (file.size > MAX_PDF_SIZE) {
        throw new Error('Le fichier PDF ne doit pas dépasser 10 Mo');
      }
      if (!file.type.includes('pdf') && !file.name.endsWith('.pdf')) {
        throw new Error('Seuls les fichiers PDF sont acceptés');
      }
      const arrayBuffer = await file.arrayBuffer();
      const pdfText = await extractTextFromPDF(Buffer.from(arrayBuffer));
      if (!pdfText || pdfText.trim().length < 20) {
        throw new Error('Le PDF ne contient pas assez de texte exploitable');
      }
      // Combiner texte saisi + texte PDF
      content = content ? `${content}\n\n${pdfText}` : pdfText;
    }

    return {
      deck_id: deckId,
      content,
      ...(provider ? { provider } : {}),
      ...(model ? { model } : {}),
      ...(cardCountStr ? { card_count: parseInt(cardCountStr, 10) } : {}),
    };
  }

  // JSON classique
  const body = await request.json();
  return {
    deck_id: body.deck_id,
    content: body.content,
    ...(body.provider ? { provider: body.provider } : {}),
    ...(body.model ? { model: body.model } : {}),
    ...(body.card_count ? { card_count: body.card_count } : {}),
  };
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const { deck_id, content, provider: requestedProvider, model, card_count } = await parseRequestBody(request);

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

    // Vérifier si l'user est Pro (bypass du freemium gate)
    const { data: isProRaw } = await supabase.rpc('is_pro_user', {
      p_user_id: user.id,
    });
    const isPro = Boolean(isProRaw);

    // Freemium gate : vérifier le quota mensuel de cartes IA (skip pour Pro)
    const { data: usedRaw, error: usageError } = await supabase.rpc(
      'count_ai_cards_this_month',
      { p_user_id: user.id },
    );
    if (usageError) {
      console.warn('[generate-cards] Impossible de lire count_ai_cards_this_month', usageError);
    }
    const used = (usedRaw as number | null) ?? 0;
    const freemiumLimit = FREEMIUM_LIMITS.AI_CARDS_PER_MONTH;
    const requested = card_count ?? 10;

    const buildUsage = (usedCount: number) =>
      isPro
        ? { used: usedCount, limit: -1, remaining: -1, isPro: true }
        : {
            used: usedCount,
            limit: freemiumLimit,
            remaining: Math.max(0, freemiumLimit - usedCount),
            isPro: false,
          };

    if (!isPro && used >= freemiumLimit) {
      return NextResponse.json(
        {
          error: 'Limite freemium atteinte',
          code: 'AI_LIMIT_REACHED',
          usage: buildUsage(used),
        },
        { status: 429 },
      );
    }

    if (!isPro && used + requested > freemiumLimit) {
      return NextResponse.json(
        {
          error: `Quota insuffisant : ${freemiumLimit - used} cartes restantes ce mois-ci (vous demandez ${requested}).`,
          code: 'AI_LIMIT_WOULD_EXCEED',
          usage: buildUsage(used),
        },
        { status: 429 },
      );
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
      ...(card.source_text ? { source_text: card.source_text } : {}),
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

    console.warn(
      `[generate-cards] user=${user.id} provider=${providerName} model=${result.model} cards=${result.cards.length} duration=${durationMs}ms`,
    );

    const newUsed = used + (insertedCards?.length ?? 0);

    return NextResponse.json({
      cards: insertedCards,
      provider: providerName,
      model: result.model,
      duration_ms: durationMs,
      usage: buildUsage(newUsed),
    });
  } catch (err) {
    console.error('[generate-cards] Error:', err);
    const message = err instanceof Error ? err.message : 'Erreur interne';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
