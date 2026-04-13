Implémente la feature suivante pour Mnemo :

**Feature** : $ARGUMENTS

## Instructions

1. Lis d'abord les user stories pertinentes dans @docs/user-stories.md
2. Identifie les fichiers à modifier ou créer
3. Commence par les types dans `packages/shared/types/`
4. Implémente la logique métier dans `packages/shared/`
5. Écris les tests unitaires AVANT l'intégration UI
6. Implémente le composant mobile dans `apps/mobile/`
7. Adapte pour le web dans `apps/web/` si applicable
8. Lance `pnpm typecheck && pnpm lint && pnpm test` pour vérifier

## Rappels

- Mobile-first : commence toujours par le mobile
- 1 écran = 1 action : pas de surcharge cognitive
- Transitions < 300ms entre les cartes
- Tout texte UI en français
- Teste sur iOS et Android
