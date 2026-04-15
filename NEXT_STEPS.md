# Mnemo — Prochaines étapes

État du projet au 2026-04-15. Le scaffolding monorepo est en place (Turborepo, Expo, Next.js 15, `packages/shared` avec types + wrapper FSRS + clients API). La base de données est initialisée et les deux instances Supabase sont opérationnelles.

---

## ✅ Étape 1 — Base de données Supabase (terminée)

- [x] Migration `20260415120000_initial_schema.sql` — tables `users`, `decks`, `cards`, `reviews`, `sessions`
- [x] RLS policies sur toutes les tables (un utilisateur ne voit que ses données)
- [x] Index sur `reviews.scheduled_at` et `reviews.user_id` (critique pour la queue FSRS)
- [x] Colonne `fsrs_state JSONB` sur `reviews` et `cards`
- [x] Migration `20260415130000_add_missing_indexes.sql` — index de performance complémentaires
- [x] Migrations appliquées sur CLI local (`supabase db push --local`) et Docker self-hosted (`Get-Content | docker exec`)
- [x] Types TS générés : `packages/shared/src/types/database.ts`
- [x] Trigger `handle_new_user` : crée automatiquement la row `users` à l'inscription

> **Infrastructure :** 2 instances Supabase locales — CLI local (Studio: http://127.0.0.1:54323) + Docker self-hosted (Studio: http://localhost:8000). Voir `.claude/commands/supabase.md` pour la procédure de migration.

---

## ✅ Étape 2 — Authentification (terminée)

- [x] Flow email/password (Supabase Auth)
- [x] Page login web : `apps/web/src/app/(auth)/login/page.tsx` — formulaire + Server Action
- [x] Page signup web : `apps/web/src/app/(auth)/signup/page.tsx`
- [x] Route callback OAuth/magic link : `apps/web/src/app/auth/callback/route.ts`
- [x] Layout `(auth)` web : `apps/web/src/app/(auth)/layout.tsx`
- [x] Layout `(app)` protégé web : `apps/web/src/app/(app)/layout.tsx` — vérifie session SSR
- [x] Middleware web mis à jour — protège routes + redirige users connectés hors de /login
- [x] Client Supabase mobile avec MMKV : `apps/mobile/lib/supabase.ts`
- [x] Hook `useSession` : `apps/mobile/hooks/useSession.ts`
- [x] Écrans login/signup mobile : `apps/mobile/app/(auth)/login.tsx` + `signup.tsx`
- [x] Protection routes mobile via `AuthGuard` dans `_layout.tsx`
- [x] Export `Database` depuis `packages/shared/src/types/index.ts`
- [ ] Google SSO *(V1)*
- [ ] Apple SSO *(V1)*

---

## 🔴 Étape 3 — CRUD Decks & Cards (prochain)

- [ ] Écran liste des decks (mobile + web)
- [ ] Création / édition / suppression de deck
- [ ] Création manuelle d'une carte (type `basic` d'abord, `cloze` ensuite)
- [ ] Tests unitaires pour `packages/shared/src/api/decks.ts` et `packages/shared/src/api/cards.ts`

---

## Étape 4 — Boucle de révision FSRS

Le scheduler existe déjà dans `packages/shared/src/fsrs/`. Il faut maintenant le brancher à l'UI.

- [ ] Écran de révision mobile (`apps/mobile/app/review/`) : 3 boutons Pas su / Hésité / Su
- [ ] Transitions entre cartes < 300ms (principe produit)
- [ ] Persistance de `fsrs_state` après chaque review via `packages/shared/src/api/reviews.ts`
- [ ] Gestion de la queue du jour (cartes dues + nouvelles) via `packages/shared/src/fsrs/queue.ts`
- [ ] Catch-up après absence via `packages/shared/src/fsrs/catchup.ts` — sans message culpabilisant
- [ ] Écran fin de session (stats + encouragement)

---

## Étape 5 — Génération IA (Gemini 3 Flash)

- [ ] Supabase Edge Function `generate-cards` : texte → flashcards JSON
- [ ] Badge « IA — à vérifier » sur chaque carte générée (`ai_generated=true`, `ai_verified=false`)
- [ ] Écran de validation en batch des cartes IA
- [ ] Rate limiting via Redis (queue IA)

---

## Étape 6 — Gamification & stats

- [ ] Streak quotidien + streak freeze
- [ ] XP basés sur la stabilité FSRS (pas le temps passé)
- [ ] Écran stats : rétention, reviews par jour, heatmap
- [ ] Page profil

---

## Étape 7 — Qualité & déploiement

- [ ] Tests E2E : Playwright (web) + Maestro (mobile)
- [ ] CI GitHub Actions : `pnpm typecheck && pnpm lint && pnpm test` sur chaque PR
- [ ] PostHog branché (web + mobile)
- [ ] Build Docker web testé (`apps/web/Dockerfile` existe déjà)
- [ ] Premier build EAS mobile (TestFlight + Play Internal)

---

## Ordre recommandé

1. ~~**Étape 1** (migrations)~~ ✅
2. ~~**Étape 2** (auth)~~ ✅
3. **Étapes 3 + 4 en parallèle** — decks/cards côté CRUD, boucle de révision côté UX
4. **Étape 5** (IA) — différenciant produit, mais reporter si le scope MVP glisse
5. **Étapes 6 + 7** — avant la première beta fermée

## Références

- [docs/planning.docx](docs/planning.docx) — planning 6 sprints / 20 semaines
- [docs/user-stories.docx](docs/user-stories.docx) — 9 epics, 35 US
- [docs/user-stories-addendum.docx](docs/user-stories-addendum.docx) — US audio/vidéo + stack IA
- [.claude/commands/supabase.md](.claude/commands/supabase.md) — guide migrations deux instances
