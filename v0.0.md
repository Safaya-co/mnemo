# Mnemo — Prochaines étapes

État du projet au 2026-04-16. Le MVP est quasi-complet : auth (email + SSO), CRUD decks/cards, boucle FSRS v6, génération IA multi-provider, gamification/stats, onboarding mobile, profil mobile, rate limiting IA. Reste : build EAS, tests Maestro, landing page, paiement, notifications.

> **Roadmap complète V1.0→V4.0 :** voir [Next_step_2.md](Next_step_2.md)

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
- [x] Google SSO *(V1)*
- [x] Apple SSO *(V1)*

---

## ✅ Étape 3 — CRUD Decks & Cards (terminée)

- [x] Dashboard web : liste des decks (`(app)/dashboard/page.tsx`)
- [x] Page détail deck web avec liste des cartes (`(app)/deck/[id]/page.tsx`)
- [x] Formulaire création deck web (`(app)/deck/new/`)
- [x] Formulaire ajout carte web (inline dans la page détail)
- [x] Suppression deck web (via `DeckActions` Client Component)
- [x] Écran liste decks mobile (`(tabs)/decks.tsx`) avec React Query
- [x] Écran création deck mobile (`deck/new.tsx`)
- [x] Écran détail deck mobile + liste cartes (`deck/[id].tsx`)
- [x] Écran création carte mobile (`deck/[id]/card-new.tsx`)
- [x] QueryProvider branché web + mobile
- [x] Badge « IA — à vérifier » sur les cartes IA non vérifiées

> **Pattern web :** RSC pour le fetch initial → `router.refresh()` après mutation Client Component
> **Pattern mobile :** React Query `useQuery` + `useMutation` avec `invalidateQueries`

---

## ✅ Étape 4 — Boucle de révision FSRS (terminée)

- [x] Écran de révision mobile (`apps/mobile/app/review/[deckId].tsx`) : 3 boutons Pas su / Hésité / Su
- [x] Transitions entre cartes < 300ms : slide out 120ms + slide in 150ms = 270ms total
- [x] Flip recto → verso : crossfade opacity 280ms
- [x] Persistance `fsrs_state` : `updateCard` + `createReview` après chaque note
- [x] Queue prioritisée via `sortCardsByPriority` (overdue → due → new, 1 new : 5 reviews)
- [x] Catch-up après absence via `selectCatchupCards` (cap à 30 cartes, message bienveillant)
- [x] Barre de progression + compteur de cartes dans le header
- [x] Écran fin de session : stats (cartes, % correct, XP) + message d'encouragement contextualisé
- [x] `createSession` au démarrage, `endSession` à la fin
- [x] Bouton « Réviser » dans `apps/mobile/app/deck/[id].tsx`

> **Pattern :** `useEffect` initialise la queue quand `allCards` + `session` sont prêts. API calls fire-and-forget (optimistic). Animations via `Animated.timing` avec `useNativeDriver: true`.

---

## ✅ Étape 5 — Génération IA multi-provider (terminée)

- [x] Architecture multi-provider : Gemini, OpenAI, Mistral via API OpenAI-compatible
- [x] BYOK (Bring Your Own Key) : l'utilisateur peut connecter sa propre clé API
- [x] Table `user_api_keys` avec chiffrement AES-256-GCM (clés stockées chiffrées)
- [x] Supabase Edge Function `generate-cards` : texte → flashcards JSON
- [x] Supabase Edge Function `manage-api-keys` : CRUD + test de clé avant sauvegarde
- [x] Badge « IA — à vérifier » sur chaque carte générée (`ai_generated=true`, `ai_verified=false`)
- [x] Validation individuelle (bouton ✓ par carte) + batch (« Tout valider »)
- [x] Page Paramètres web : gestion des clés API (ajout, suppression, test)
- [x] Formulaire « Générer avec l'IA » dans la page deck (choix du provider)
- [x] Fallback automatique : clé utilisateur → clé plateforme
- [x] Rate limiting via Redis (queue IA) *(V1)*

> **Architecture :** Tous les providers supportent le format OpenAI chat/completions.
> L'Edge Function résout le provider → cherche la clé utilisateur → fallback sur la clé plateforme → appelle l'API → insère les cartes avec `ai_generated=true`.
> Les clés sont chiffrées avec AES-256-GCM (Web Crypto API) avant stockage.

---

## ✅ Étape 6 — Gamification & stats (terminée)

- [x] Streak quotidien : calcul à partir de l'historique de reviews, mise à jour en BDD après chaque session
- [x] XP basés sur la stabilité FSRS (pas le temps passé) — `calculateXP()` dans `packages/shared`
- [x] Dashboard web enrichi : streak, cartes à réviser, objectif du jour, barre de progression, maîtrise par deck
- [x] Dashboard mobile (onglet Accueil) : streak, objectif du jour, CTA révision, liste des decks avec statut
- [x] Page profil web : heatmap d'activité (12 semaines), bar chart 7 jours, taux de rétention, maîtrise globale, sessions récentes
- [x] API partagées : `getUser`, `updateUser`, `getSessionHistory` dans `packages/shared/api`
- [x] Streak freeze : logique `shouldFreezeStreak()` dans `packages/shared/utils`
- [x] Page profil mobile *(V1)*

> **Architecture :** Les utilitaires (streak, XP, mastery) vivent dans `packages/shared/utils`. Le calcul du streak se fait côté client à partir de l'historique de reviews — le résultat est persisté dans `users.streak_count` après chaque session de révision.

---

## 🔄 Étape 7 — Qualité & déploiement (en cours)

- [x] Tests unitaires : 40 tests (cloze, streak, scheduler, xp, mastery) — Vitest
- [x] Config Playwright + tests E2E de base (auth redirect, smoke) — `apps/web/e2e/`
- [x] CI GitHub Actions : `.github/workflows/ci.yml` — typecheck, lint, test, Docker build, E2E
- [x] Lint + typecheck clean sur les 3 packages
- [x] Dockerfile web mis à jour (hoisted deps fix)
- [x] `.gitignore` corrigé (pnpm-lock.yaml conservé)
- [x] PostHog branché (web + mobile) — `posthog-js` + `posthog-react-native`
- [x] Build Docker web testé en production
- [ ] Premier build EAS mobile (TestFlight + Play Internal)
- [ ] Tests E2E Maestro (mobile)

---

## Ordre recommandé

1. ~~**Étape 1** (migrations)~~ ✅
2. ~~**Étape 2** (auth)~~ ✅
3. ~~**Étape 3** (CRUD decks & cards)~~ ✅
4. ~~**Étape 4** (boucle de révision FSRS)~~ ✅
5. ~~**Étape 5** (IA multi-provider)~~ ✅
6. ~~**Étapes 6 + 7** (gamification + qualité)~~ ✅ (sauf EAS build + Maestro)

### Prochaines priorités (V1.0 Launch)

- [ ] **Premier build EAS mobile** — TestFlight + Play Internal
- [ ] **Tests E2E Maestro** — onboarding, création deck, session review
- [ ] **Landing page publique** — SEO, waitlist, screenshots, CTA
- [ ] **Intégration Stripe / RevenueCat** — freemium + Pro 4,99 €/mois
- [ ] **Notifications push mobile** — rappel quotidien configurable
- [ ] **Flow onboarding web** — même flux adapté responsive
- [ ] **Deck démo par matière** — 5 cartes démo (médecine, droit, langues)
- [ ] **Fiche App Store + Play Store** — screenshots, description

## Références

- [Next_step_2.md](Next_step_2.md) — roadmap détaillée V1.0 → V4.0 (110+ tâches)
- [docs/planning.docx](docs/planning.docx) — planning 6 sprints / 20 semaines
- [docs/user-stories.docx](docs/user-stories.docx) — 9 epics, 35 US
- [docs/user-stories-addendum.docx](docs/user-stories-addendum.docx) — US audio/vidéo + stack IA
- [.claude/commands/supabase.md](.claude/commands/supabase.md) — guide migrations deux instances
