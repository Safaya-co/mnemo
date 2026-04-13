Crée une migration Supabase pour : $ARGUMENTS

## Instructions

1. Vérifie le schéma actuel dans `supabase/migrations/`
2. Crée un nouveau fichier : `supabase/migrations/YYYYMMDDHHMMSS_description.sql`
3. Écris le SQL avec :
   - `CREATE TABLE` ou `ALTER TABLE` selon le besoin
   - Les index nécessaires pour les requêtes fréquentes
   - Les policies RLS (l'utilisateur ne voit que ses données : `auth.uid() = user_id`)
   - Les triggers si nécessaire (ex. `updated_at`)
4. Mets à jour les types TypeScript : lance `supabase gen types typescript --local > packages/shared/types/supabase.ts`
5. Vérifie que les types dans `packages/shared/types/` sont cohérents

## Règles SQL

- RLS activé sur toute table user-facing
- Nommage : snake_case pour les tables et colonnes
- Toujours un `id UUID DEFAULT gen_random_uuid() PRIMARY KEY`
- Toujours `created_at TIMESTAMPTZ DEFAULT now()`
- Les FK ont un `ON DELETE CASCADE` sauf raison explicite
- JSONB pour les données FSRS et les métadonnées flexibles
