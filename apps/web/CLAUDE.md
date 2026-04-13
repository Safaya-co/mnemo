# apps/web — Next.js 15

## Setup

- Next.js 15 App Router avec TypeScript strict
- Tailwind CSS v4 pour le styling
- Server Components par défaut, `"use client"` uniquement quand nécessaire

## Patterns

- Pages dans `app/` avec les conventions App Router
- API routes dans `app/api/` pour les webhooks (Stripe, Supabase)
- Middleware dans `middleware.ts` pour la protection des routes auth
- RSC (React Server Components) pour le chargement des decks et du dashboard
- Skeleton screens pour tout chargement > 200ms

## Pages principales

- `app/page.tsx` : landing page publique (SEO)
- `app/(app)/dashboard/page.tsx` : écran d'accueil connecté
- `app/(app)/review/[deckId]/page.tsx` : session de révision
- `app/(app)/import/page.tsx` : import de contenu
- `app/(auth)/login/page.tsx` : authentification

## Règles spécifiques

- SSR/RSC pour le SEO de la landing page et des pages marketing
- Le layout `(app)` vérifie l'auth via middleware, pas dans chaque page
- Pas de `getServerSideProps` — on est en App Router
- Les images passent par `next/image` avec le loader Cloudflare R2
- Responsive : mobile-first breakpoints (sm → md → lg)
