Implémente la user story $ARGUMENTS

## Instructions

1. Cherche la user story dans @docs/user-stories.md (format : US-XXX)
2. Lis les critères d'acceptance — chaque critère = un comportement vérifiable
3. Planifie l'implémentation :
   - Quels types faut-il ajouter/modifier dans `packages/shared/types/` ?
   - Quelle logique métier dans `packages/shared/` ?
   - Quels composants UI (mobile puis web) ?
   - Quelles requêtes Supabase ?
   - Faut-il une migration DB ?
4. Implémente dans cet ordre : types → logique → tests → UI mobile → UI web
5. Pour chaque critère d'acceptance, confirme qu'il est couvert par le code OU par un test

## Checklist finale

- [ ] Tous les critères d'acceptance sont implémentés
- [ ] Tests unitaires pour la logique métier
- [ ] `pnpm typecheck` passe
- [ ] `pnpm lint` passe
- [ ] Pas de `any` TypeScript
- [ ] Texte UI en français
- [ ] Mobile-first vérifié
