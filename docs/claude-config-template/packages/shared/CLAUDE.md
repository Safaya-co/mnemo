# packages/shared — Code partagé

Ce package contient toute la logique métier partagée entre mobile et web. Aucune dépendance React Native ou Next.js ici — uniquement du TypeScript pur.

## Structure

- `types/` : types et interfaces (User, Deck, Card, Review, Session, FSRSState)
- `fsrs/` : wrapper autour de ts-fsrs. Scheduling, calcul next review, stabilité
- `api/` : client Supabase typé, fonctions CRUD, requêtes
- `utils/` : helpers (dates, formatage, calculs de streak, XP)
- `constants/` : limites freemium, config par défaut, seuils FSRS

## Règles

- 100% TypeScript strict, zéro `any`
- Chaque fonction exportée DOIT avoir un test unitaire dans `__tests__/`
- Les types Supabase sont auto-générés via `supabase gen types` — ne pas les éditer à la main
- Le wrapper FSRS utilise ts-fsrs tel quel — ne pas forker ou réimplémenter l'algorithme
- Le mapping des boutons : Pas su → Rating.Again, Hésité → Rating.Hard, Su → Rating.Good
- Pas de Rating.Easy exposé à l'utilisateur (mais conservé dans ts-fsrs pour compatibilité)

## FSRS — points d'attention

- La rétention cible par défaut est 0.9 (90%) — configurable par l'utilisateur en Pro
- Le calcul de stabilité est utilisé pour : tri des cartes en session, XP, indicateur de préparation examen
- Les paramètres FSRS sont stockés par utilisateur dans `users.fsrs_params` (JSONB)
- Le mode rattrapage sélectionne les cartes par stabilité croissante (les plus fragiles d'abord)
