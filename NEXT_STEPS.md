# Mnemo — Prochaines étapes

État du projet au 2026-04-15. Le scaffolding monorepo est en place (Turborepo, Expo, Next.js 15, `packages/shared` avec types + wrapper FSRS + clients API). Il manque encore la base de données, l'auth et les écrans fonctionnels.

---

## Étape 1 — Base de données Supabase (bloquant)

Le dossier [supabase/migrations/](supabase/migrations/) n'existe pas encore. C'est le premier blocage : sans schéma, les clients API dans [packages/shared/src/api/](packages/shared/src/api/) ne peuvent pas tourner.

- [ ] Créer `supabase/migrations/0001_initial_schema.sql` avec les tables `users`, `decks`, `cards`, `reviews`, `sessions` (voir [CLAUDE.md](CLAUDE.md#schéma-de-base-de-données-tables-principales))
- [ ] Ajouter les RLS policies (un utilisateur ne voit que ses propres decks/cards/reviews)
- [ ] Index sur `reviews.scheduled_at` et `reviews.user_id` (critique pour la queue FSRS)
- [ ] Colonne `fsrs_state JSONB` sur `reviews`
- [ ] `supabase db push` en local, vérifier avec `supabase db diff`
- [ ] Générer les types TS : `supabase gen types typescript` → `packages/shared/src/types/database.ts`

## Étape 2 — Authentification

- [ ] Flow email + magic link (Supabase Auth)
- [ ] Google SSO + Apple SSO
- [ ] Écran onboarding mobile : [apps/mobile/app/onboarding/](apps/mobile/app/onboarding/) — demander `daily_goal` + `exam_date`
- [ ] Page login/signup web : `apps/web/src/app/(auth)/`
- [ ] Middleware de protection des routes (web + mobile)
- [ ] Créer automatiquement la row `users` via trigger Supabase sur `auth.users`

## Étape 3 — CRUD Decks & Cards

- [ ] Écran liste des decks (mobile + web)
- [ ] Création / édition / suppression de deck
- [ ] Création manuelle d'une carte (type `basic` d'abord, `cloze` ensuite)
- [ ] Tests unitaires pour [packages/shared/src/api/decks.ts](packages/shared/src/api/decks.ts) et [packages/shared/src/api/cards.ts](packages/shared/src/api/cards.ts)

## Étape 4 — Boucle de révision FSRS

Le scheduler existe déjà dans [packages/shared/src/fsrs/](packages/shared/src/fsrs/). Il faut maintenant le brancher à l'UI.

- [ ] Écran de révision mobile (`apps/mobile/app/review/`) : 3 boutons Pas su / Hésité / Su
- [ ] Transitions entre cartes < 300ms (principe produit)
- [ ] Persistance de `fsrs_state` après chaque review via [packages/shared/src/api/reviews.ts](packages/shared/src/api/reviews.ts)
- [ ] Gestion de la queue du jour (cartes dues + nouvelles) via [packages/shared/src/fsrs/queue.ts](packages/shared/src/fsrs/queue.ts)
- [ ] Catch-up après absence via [packages/shared/src/fsrs/catchup.ts](packages/shared/src/fsrs/catchup.ts) — sans message culpabilisant
- [ ] Écran fin de session (stats + encouragement)

## Étape 5 — Génération IA (Gemini 3 Flash)

- [ ] Supabase Edge Function `generate-cards` : texte → flashcards JSON
- [ ] Badge « IA — à vérifier » sur chaque carte générée (`ai_generated=true`, `ai_verified=false`)
- [ ] Écran de validation en batch des cartes IA
- [ ] Rate limiting via Redis (queue IA)

## Étape 6 — Gamification & stats

- [ ] Streak quotidien + streak freeze
- [ ] XP basés sur la stabilité FSRS (pas le temps passé)
- [ ] Écran stats : rétention, reviews par jour, heatmap
- [ ] Page profil

## Étape 7 — Qualité & déploiement

- [ ] Tests E2E : Playwright (web) + Maestro (mobile)
- [ ] CI GitHub Actions : `pnpm typecheck && pnpm lint && pnpm test` sur chaque PR
- [ ] PostHog branché (web + mobile)
- [ ] Build Docker web testé (`apps/web/Dockerfile` existe déjà)
- [ ] Premier build EAS mobile (TestFlight + Play Internal)

---

## Ordre recommandé

1. **Étape 1** (migrations) — débloque tout le reste
2. **Étape 2** (auth) — nécessaire pour tester un vrai user
3. **Étapes 3 + 4 en parallèle** — decks/cards côté CRUD, boucle de révision côté UX
4. **Étape 5** (IA) — différenciant produit, mais reporter si le scope MVP glisse
5. **Étapes 6 + 7** — avant la première beta fermée

## Références

- [docs/planning.docx](docs/planning.docx) — planning 6 sprints / 20 semaines
- [docs/user-stories.docx](docs/user-stories.docx) — 9 epics, 35 US
- [docs/user-stories-addendum.docx](docs/user-stories-addendum.docx) — US audio/vidéo + stack IA
