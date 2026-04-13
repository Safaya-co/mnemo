# Mnemo — App de révision SRS + IA

Application web et mobile d'aide à la révision pour étudiants. Combine l'algorithme FSRS v6 (répétition espacée) avec une UX mobile-first simple et une génération IA de flashcards.

Cible MVP : étudiants PASS/médecine en France.

## Stack technique

- **Monorepo** : Turborepo — `apps/mobile`, `apps/web`, `packages/shared`
- **Mobile** : React Native (Expo) + expo-router
- **Web** : Next.js 15 (App Router) + TypeScript strict
- **Backend / BDD** : Supabase (PostgreSQL + Auth + Storage + Realtime)
- **Cache** : Redis (sessions, queues IA, leaderboards)
- **SRS** : ts-fsrs dans `packages/shared` — FSRS v6, ne pas réimplémenter
- **IA** : Gemini 3 Flash (API) pour génération de cartes et transcription audio
- **Stockage fichiers** : Cloudflare R2
- **Auth** : Supabase Auth (email + Google SSO + Apple SSO)
- **Analytics** : PostHog
- **Déploiement web** : Docker (image standalone Next.js) — déployable sur Vercel, Railway, Fly.io, VPS ou tout hébergeur Docker
- **Déploiement mobile** : EAS Build (Expo Application Services)
- **Container** : `apps/web/Dockerfile` multi-stage (deps → builder → runner), `docker-compose.yml` à la racine

## Architecture

```
mnemo/
├── apps/
│   ├── mobile/          # React Native Expo
│   │   ├── app/         # expo-router (file-based routing)
│   │   ├── components/  # composants mobile-specific
│   │   └── hooks/       # hooks mobile-specific
│   └── web/             # Next.js 15
│       ├── app/         # App Router pages et layouts
│       ├── components/  # composants web-specific
│       └── lib/         # utilitaires web
├── packages/
│   └── shared/          # code partagé mobile + web
│       ├── types/       # types TypeScript (User, Deck, Card, Review)
│       ├── fsrs/        # wrapper ts-fsrs + logique de scheduling
│       ├── api/         # client Supabase partagé
│       └── utils/       # helpers communs
├── supabase/
│   ├── migrations/      # SQL migrations
│   └── functions/       # Edge Functions (IA, webhooks)
└── CLAUDE.md
```

## Commandes

- `pnpm dev` : lance web + mobile en parallèle
- `pnpm dev:web` : Next.js dev server (port 3000)
- `pnpm dev:mobile` : Expo dev server
- `pnpm build` : build web + packages
- `pnpm test` : tests unitaires (vitest)
- `pnpm test:e2e` : tests end-to-end (Playwright web, Maestro mobile)
- `pnpm lint` : ESLint + Prettier check
- `pnpm typecheck` : tsc --noEmit sur tout le monorepo
- `supabase db push` : applique les migrations
- `supabase functions serve` : lance les Edge Functions en local

## Conventions de code

- TypeScript strict partout, jamais de `any`
- Exports nommés, pas de default exports
- Composants React : functional components + hooks uniquement
- Styling : NativeWind (Tailwind pour RN) côté mobile, Tailwind CSS côté web
- Nommage fichiers : kebab-case pour les fichiers, PascalCase pour les composants
- State management : Zustand pour l'état client, React Query pour le serveur
- Tests : chaque feature a au minimum un test unitaire et un test d'intégration
- Pas de logique métier dans les composants — toujours dans `packages/shared`
- Tout texte UI en français pour le MVP. Les clés i18n viendront en V2

## Schéma de base de données (tables principales)

- `users` : id, email, created_at, streak_count, streak_freeze_available, daily_goal, exam_date
- `decks` : id, user_id, name, icon, color, subject, created_at
- `cards` : id, deck_id, type (basic|cloze|image_occlusion), front, back, ai_generated, ai_verified, created_at
- `reviews` : id, card_id, user_id, rating (again|hard|good), scheduled_at, reviewed_at, fsrs_state (JSON)
- `sessions` : id, user_id, started_at, ended_at, cards_reviewed, cards_correct

Les colonnes FSRS (stability, difficulty, elapsed_days, scheduled_days, state) sont stockées dans `fsrs_state` en JSONB.

## Principes produit (IMPORTANT)

- **Mobile-first** : toute feature est d'abord conçue pour mobile, puis adaptée web
- **1 écran = 1 action** : jamais plus d'un choix par écran
- **< 300ms** : toute transition entre cartes doit être sous 300ms
- **< 500ms** : tout chargement d'écran doit être sous 500ms
- **3 boutons** : Pas su (Again) / Hésité (Hard) / Su (Good) — jamais 4 comme Anki
- **L'app pardonne** : l'absence est une donnée, pas une faute. Jamais de message culpabilisant
- **IA vérifiée** : chaque carte IA porte un badge « IA — à vérifier » jusqu'à validation manuelle
- **Gamification = rétention réelle** : XP basés sur la stabilité FSRS, pas le temps passé

## Règles de travail

- TOUJOURS lancer `pnpm typecheck` et `pnpm lint` avant de commit
- TOUJOURS écrire un test pour toute nouvelle fonction dans `packages/shared`
- NE JAMAIS commit de clés API, tokens, ou secrets. Utiliser les variables d'environnement
- NE JAMAIS modifier le schéma Supabase sans créer une migration
- Garder les PR petites et focalisées (1 feature ou 1 fix par PR)
- Les messages de commit suivent Conventional Commits : `feat:`, `fix:`, `refactor:`, `test:`, `docs:`

## Fichiers de référence

- @docs/user-stories.docx pour les user stories détaillées (9 epics, 35 US)
- @docs/user-stories-addendum.docx pour les US audio/vidéo + stack IA (2 epics, 9 US)
- @docs/planning.docx pour le planning sprint (6 sprints, 20 semaines)
- @docs/claude-config-template/ pour les templates de commandes Claude Code
- @supabase/migrations/ pour l'historique des migrations
