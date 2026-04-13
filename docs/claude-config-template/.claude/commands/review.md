Review le code modifié dans cette PR.

## Checklist de review

### TypeScript
- [ ] Pas de `any` — tout est typé strictement
- [ ] Les types partagés sont dans `packages/shared/types/`
- [ ] Les fonctions ont des types de retour explicites

### Architecture
- [ ] La logique métier est dans `packages/shared/`, pas dans les composants UI
- [ ] Pas de duplication entre mobile et web
- [ ] Les requêtes Supabase passent par le client partagé

### Performance
- [ ] Pas de re-renders inutiles (memo, useMemo, useCallback si nécessaire)
- [ ] Les listes utilisent FlatList (mobile) ou virtualization (web)
- [ ] Les images sont optimisées (next/image web, expo-image mobile)

### UX Mnemo
- [ ] Mobile-first respecté
- [ ] 1 action par écran
- [ ] Texte UI en français
- [ ] Pas de message culpabilisant
- [ ] Skeleton screens pour les chargements
- [ ] Transitions fluides (< 300ms)

### Sécurité
- [ ] RLS Supabase en place si nouvelle table
- [ ] Pas de secret en dur dans le code
- [ ] Les inputs utilisateur sont validés (zod)

### Tests
- [ ] Tests unitaires pour la logique métier
- [ ] Les edge cases sont couverts (offline, erreur réseau, timeout IA)
