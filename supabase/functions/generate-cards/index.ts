import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const PROVIDER_CONFIGS: Record<string, { baseUrl: string; defaultModel: string }> = {
  gemini: {
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    defaultModel: 'gemini-2.5-flash-preview-05-20',
  },
  openai: {
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
  },
  mistral: {
    baseUrl: 'https://api.mistral.ai/v1',
    defaultModel: 'mistral-small-latest',
  },
}

const SYSTEM_PROMPT = `Tu es un expert en création de flashcards pour étudiants en médecine.
À partir du contenu fourni, génère des flashcards claires et concises.
Chaque flashcard a un recto (question) et un verso (réponse).
Réponds UNIQUEMENT en JSON valide avec le format :
{ "cards": [{ "type": "basic", "front": "...", "back": "..." }] }
Les questions doivent tester la compréhension, pas la mémorisation brute.
Utilise des questions variées : définitions, mécanismes, comparaisons, cas cliniques simples.
Toutes les cartes doivent être en français.`

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const start = Date.now()

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return jsonResponse({ error: 'Non authentifié' }, 401)
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    )

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return jsonResponse({ error: 'Non authentifié' }, 401)
    }

    // Rate limiting via PostgreSQL function
    const { data: allowed, error: rlError } = await supabase.rpc('check_ai_rate_limit', {
      p_user_id: user.id,
      p_max_requests: 10,
      p_window_seconds: 3600,
    })

    if (rlError) throw rlError
    if (!allowed) {
      return jsonResponse({ error: 'Limite de requêtes atteinte (10/h). Réessaie plus tard.' }, 429)
    }

    // Parse request
    const body = await req.json()
    const { deck_id, content, provider: reqProvider, model: reqModel, card_count } = body as {
      deck_id: string
      content: string
      provider?: string
      model?: string
      card_count?: number
    }

    if (!deck_id || !content) {
      return jsonResponse({ error: 'deck_id et content sont requis' }, 400)
    }

    const provider = reqProvider ?? 'gemini'
    const config = PROVIDER_CONFIGS[provider]
    if (!config) {
      return jsonResponse({ error: `Provider inconnu : ${provider}` }, 400)
    }

    const model = reqModel ?? config.defaultModel

    // Resolve API key: user key → platform key
    const { data: userKeys } = await supabase
      .from('user_api_keys')
      .select('encrypted_key, iv, key_hint')
      .eq('user_id', user.id)
      .eq('provider', provider)
      .limit(1)

    let apiKey: string | undefined

    if (userKeys && userKeys.length > 0) {
      // Decrypt user key with platform encryption key
      const encryptionKey = Deno.env.get('API_KEY_ENCRYPTION_KEY')
      if (encryptionKey) {
        try {
          apiKey = await decryptKey(userKeys[0].encrypted_key, userKeys[0].iv, encryptionKey)
        } catch {
          // Fallback to platform key if decryption fails
        }
      }
    }

    if (!apiKey) {
      const envKey = `${provider.toUpperCase()}_API_KEY`
      apiKey = Deno.env.get(envKey)
    }

    if (!apiKey) {
      return jsonResponse({ error: `Aucune clé API disponible pour ${provider}` }, 400)
    }

    // Call AI provider (OpenAI-compatible endpoint)
    const numCards = card_count ?? 5
    const userPrompt = `Génère exactement ${numCards} flashcards à partir du contenu suivant :\n\n${content}`

    const aiResponse = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
        response_format: { type: 'json_object' },
      }),
    })

    if (!aiResponse.ok) {
      const errText = await aiResponse.text()
      return jsonResponse({ error: `Erreur ${provider} : ${aiResponse.status} — ${errText}` }, 502)
    }

    const aiData = await aiResponse.json()
    const rawContent = aiData.choices?.[0]?.message?.content ?? ''

    let generatedCards: { type: string; front: string; back: string }[]
    try {
      const parsed = JSON.parse(rawContent)
      generatedCards = parsed.cards ?? []
    } catch {
      return jsonResponse({ error: 'Réponse IA invalide (JSON parsing failed)' }, 502)
    }

    // Insert cards into database
    const cardsToInsert = generatedCards.map((c) => ({
      deck_id,
      type: c.type === 'cloze' ? 'cloze' : 'basic',
      front: c.front,
      back: c.back,
      ai_generated: true,
      ai_verified: false,
    }))

    const { data: insertedCards, error: insertError } = await supabase
      .from('cards')
      .insert(cardsToInsert)
      .select()

    if (insertError) throw insertError

    const duration_ms = Date.now() - start

    return jsonResponse({
      cards: insertedCards,
      provider,
      model,
      duration_ms,
    })
  } catch (error) {
    return jsonResponse({ error: (error as Error).message }, 500)
  }
})

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

async function decryptKey(encryptedHex: string, ivHex: string, keyBase64: string): Promise<string> {
  const keyData = Uint8Array.from(atob(keyBase64), (c) => c.charCodeAt(0))
  const key = await crypto.subtle.importKey('raw', keyData, 'AES-GCM', false, ['decrypt'])
  const iv = hexToBytes(ivHex)
  const encrypted = hexToBytes(encryptedHex)
  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, encrypted)
  return new TextDecoder().decode(decrypted)
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16)
  }
  return bytes
}
