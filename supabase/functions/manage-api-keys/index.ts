// Edge Function: manage-api-keys
// CRUD pour les clés API utilisateurs.
// POST   → sauvegarder (chiffrer + stocker)
// GET    → lister les clés (métadonnées seulement)
// DELETE → supprimer une clé

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsResponse, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { encrypt } from '../_shared/crypto.ts';
import { PROVIDERS, callProvider } from '../_shared/providers.ts';

const VALID_PROVIDERS = new Set(Object.keys(PROVIDERS));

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

    const encryptionSecret = Deno.env.get('API_KEY_ENCRYPTION_SECRET');
    if (!encryptionSecret) {
      return errorResponse('Configuration serveur manquante (API_KEY_ENCRYPTION_SECRET)', 500);
    }

    // --- Routing par méthode ---
    if (req.method === 'GET') {
      // Lister les clés de l'utilisateur (métadonnées uniquement)
      const { data: keys, error } = await supabase
        .from('user_api_keys')
        .select('id, provider, key_hint, label, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });

      if (error) return errorResponse(error.message, 500);
      return jsonResponse({ keys: keys ?? [] });
    }

    if (req.method === 'POST') {
      const body = await req.json();
      const { provider, api_key, label } = body;

      // Validation
      if (!provider || !VALID_PROVIDERS.has(provider)) {
        return errorResponse(`Provider invalide. Valeurs acceptées : ${[...VALID_PROVIDERS].join(', ')}`);
      }
      if (!api_key || typeof api_key !== 'string' || api_key.trim().length < 10) {
        return errorResponse('Clé API invalide (minimum 10 caractères)');
      }

      const trimmedKey = api_key.trim();

      // Tester la clé avant de la sauvegarder
      const providerConfig = PROVIDERS[provider];
      try {
        await callProvider(providerConfig, trimmedKey, 'Bonjour, ceci est un test. Génère 1 flashcard simple sur le mot "test".', undefined, 1);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erreur inconnue';
        return errorResponse(`La clé API est invalide ou le provider a refusé la requête : ${msg}`, 422);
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

      if (error) return errorResponse(error.message, 500);
      return jsonResponse({ key: saved }, 201);
    }

    if (req.method === 'DELETE') {
      const url = new URL(req.url);
      const keyId = url.searchParams.get('id');

      if (!keyId) return errorResponse('Paramètre "id" manquant');

      const { error } = await supabase
        .from('user_api_keys')
        .delete()
        .eq('id', keyId)
        .eq('user_id', user.id);

      if (error) return errorResponse(error.message, 500);
      return jsonResponse({ deleted: true });
    }

    return errorResponse('Méthode non supportée', 405);
  } catch (err) {
    console.error('[manage-api-keys] Error:', err);
    const message = err instanceof Error ? err.message : 'Erreur interne';
    return errorResponse(message, 500);
  }
});
