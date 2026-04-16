import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { encrypt } from '@/lib/ai/crypto';
import { PROVIDERS, callProvider } from '@/lib/ai/providers';

const VALID_PROVIDERS = new Set(Object.keys(PROVIDERS));

export async function GET() {
  try {
    const supabase = await createClient();

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const { data: keys, error } = await supabase
      .from('user_api_keys')
      .select('id, provider, key_hint, label, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ keys: keys ?? [] });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur interne';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const encryptionSecret = process.env['API_KEY_ENCRYPTION_SECRET'];
    if (!encryptionSecret) {
      return NextResponse.json({ error: 'Configuration serveur manquante (API_KEY_ENCRYPTION_SECRET)' }, { status: 500 });
    }

    const body = await request.json();
    const { provider, api_key, label } = body;

    if (!provider || !VALID_PROVIDERS.has(provider)) {
      return NextResponse.json(
        { error: `Provider invalide. Valeurs acceptées : ${[...VALID_PROVIDERS].join(', ')}` },
        { status: 400 },
      );
    }
    if (!api_key || typeof api_key !== 'string' || api_key.trim().length < 10) {
      return NextResponse.json({ error: 'Clé API invalide (minimum 10 caractères)' }, { status: 400 });
    }

    const trimmedKey = api_key.trim();

    // Tester la clé avant de la sauvegarder
    const providerConfig = PROVIDERS[provider as string];
    if (!providerConfig) {
      return NextResponse.json({ error: 'Provider invalide' }, { status: 400 });
    }
    try {
      await callProvider(providerConfig, trimmedKey, 'Bonjour, ceci est un test. Génère 1 flashcard simple sur le mot "test".', undefined, 1);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur inconnue';
      return NextResponse.json(
        { error: `La clé API est invalide ou le provider a refusé la requête : ${msg}` },
        { status: 422 },
      );
    }

    // Chiffrer et stocker
    const encryptedKey = await encrypt(trimmedKey, encryptionSecret);
    const keyHint = `...${trimmedKey.slice(-4)}`;

    const { data: saved, error } = await supabase
      .from('user_api_keys')
      .upsert(
        {
          user_id: user.id,
          provider,
          encrypted_key: encryptedKey,
          key_hint: keyHint,
          label: label?.trim() || null,
        },
        { onConflict: 'user_id,provider' },
      )
      .select('id, provider, key_hint, label, created_at')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ key: saved }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur interne';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
