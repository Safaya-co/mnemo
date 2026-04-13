# supabase/ — Base de données et Edge Functions

## Migrations

- Chaque changement de schéma = une nouvelle migration dans `migrations/`
- Nommage : `YYYYMMDDHHMMSS_description.sql`
- Toujours inclure les `ALTER TABLE` et les `CREATE INDEX` nécessaires
- RLS (Row Level Security) activé sur TOUTES les tables user-facing
- Policies RLS : un utilisateur ne voit que ses propres données (`auth.uid() = user_id`)

## Edge Functions

Deno runtime. Les fonctions vivent dans `functions/`.

- `generate-cards/` : reçoit du texte ou un PDF extrait, appelle Gemini 3 Flash, retourne des cartes JSON
- `transcribe-audio/` : reçoit un fichier audio, appelle Gemini 3 Flash multimodal, retourne la transcription
- `stripe-webhook/` : gère les événements Stripe (subscription.created, subscription.deleted, etc.)

## Règles

- Chaque Edge Function doit valider l'auth JWT en entrée
- Les appels à Gemini utilisent la clé API depuis les variables d'env Supabase (`GEMINI_API_KEY`)
- Timeout des Edge Functions : 60s max. Si la génération IA dépasse, retourner un job_id et traiter en async
- Le format de sortie IA est toujours : `{ cards: [{ type, front, back, cloze_text? }] }`
- Logger le modèle utilisé, le temps de traitement et le coût estimé pour chaque appel IA
