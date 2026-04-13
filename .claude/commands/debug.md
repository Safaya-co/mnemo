Debug le problème suivant : $ARGUMENTS

## Approche

1. **Reproduis** : identifie les étapes pour reproduire le bug
2. **Isole** : est-ce mobile, web, ou shared ? Frontend ou backend ?
3. **Diagnostique** : lis les logs, les erreurs, le state
4. **Corrige** : fix minimal et ciblé, pas de refactor opportuniste
5. **Vérifie** : lance les tests, vérifie que le fix ne casse rien d'autre

## Questions à vérifier

- Le bug est-il spécifique à iOS, Android, ou web ?
- Est-ce un problème de state (Zustand, React Query) ?
- Est-ce un problème de sync offline ?
- Est-ce un problème FSRS (scheduling, calcul de stabilité) ?
- Est-ce un problème Supabase (RLS, requête, auth) ?
- Est-ce un problème IA (timeout, format de réponse, rate limit) ?

## Après le fix

- Ajoute un test qui aurait attrapé ce bug
- Si c'est un edge case récurrent, documente-le dans le CLAUDE.md approprié
