Crée un nouvel écran ou composant : $ARGUMENTS

## Instructions

1. Détermine si c'est un écran (page) ou un composant réutilisable
2. Pour un **écran mobile** : crée dans `apps/mobile/app/`
3. Pour un **écran web** : crée dans `apps/web/app/`
4. Pour un **composant partagé** : crée dans `packages/shared/` si c'est de la logique, ou dans chaque app si c'est du UI

## Règles de design

- **1 écran = 1 action principale** — pas de multi-purpose
- **Mobile-first** — le composant doit fonctionner sur un écran 375px de large
- Utilise NativeWind (mobile) ou Tailwind (web) pour le styling
- Les couleurs utilisent les tokens du design system : `primary`, `success`, `warning`, `error`
- Les boutons de review : rouge (Pas su), orange (Hésité), vert (Su)
- Skeleton screen pour tout chargement > 200ms
- Pas de texte en dur — utilise les constantes de `packages/shared/constants/`

## Structure d'un écran type

```tsx
// Imports
// Hooks (auth, data, state)
// Loading state → Skeleton
// Error state → Message + Retry
// Success state → UI principale
```
