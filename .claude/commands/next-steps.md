---
description: Met à jour next_steps.md en fonction du travail accompli dans la conversation, puis propose les prochaines étapes au user.
argument-hint: (facultatif) note libre sur ce qui vient d'être fait
---

# Skill : Mise à jour de `next_steps.md` + proposition des prochaines étapes

Ce skill est invoqué **automatiquement à la fin de chaque traitement final** (via le hook Stop configuré dans `.claude/settings.json`).
Il peut aussi être invoqué manuellement par le user via `/next-steps`.

## Ce que tu DOIS faire

1. **Lire `next_steps.md`** en entier pour retrouver la structure (versions V1.0 → V4.0, sections, tâches avec cases ☐ / 🔄 / ✅).

2. **Identifier ce qui a été accompli pendant cette conversation** :
   - Utilise `git status` + `git diff HEAD` pour lister les fichiers touchés.
   - Consulte ta todolist interne si elle existe.
   - Croise avec les tâches actuellement ☐ TODO ou 🔄 WIP dans `next_steps.md`.

3. **Mettre à jour `next_steps.md`** avec l'outil Edit :
   - Passe les cases ☐ à ✅ pour les tâches **réellement terminées** (ne pas mentir — si une tâche est partielle, met 🔄 WIP).
   - Ajoute les **nouvelles tâches** découvertes pendant le traitement dans la bonne section/version, avec priorité P0/P1/P2.
   - Si une tâche existante a été invalidée ou réorientée, barre-la ou retire-la proprement.
   - Garde la structure markdown existante (tableaux `| | Tâche | Priorité | Statut |`).

4. **Proposer les prochaines étapes au user** en fin de réponse :
   - 3 à 5 tâches concrètes, classées par priorité (P0 d'abord).
   - Pour chaque : 1 ligne `- **[Priorité]** [Titre court] — [pourquoi maintenant / bloque quoi]`.
   - Cibler en priorité les tâches **V1.0 P0** tant que la V1.0 n'est pas livrée.
   - Proposer clairement 1 recommandation par défaut ("Je te propose de commencer par X — OK ?").

## Règles strictes

- **Ne pas réécrire** `next_steps.md` en entier — utiliser `Edit` avec remplacements ciblés.
- **Ne jamais cocher une tâche qui n'est pas réellement faite** (mieux vaut 🔄 WIP qu'un ✅ mensonger).
- **Ne pas spammer** : si aucune tâche du fichier ne correspond au travail accompli, écrire explicitement "Aucune tâche de `next_steps.md` impactée par ce traitement" et passer directement aux prochaines étapes.
- **Focus web uniquement** (consigne mémoire du user) — ne pas proposer de tâches mobile tant que la partie mobile n'est pas prise en charge.
- **Après ta mise à jour, ta réponse doit inclure** :
  1. Un résumé en 1-2 lignes des cases cochées/ajoutées.
  2. La liste "Prochaines étapes" avec la recommandation par défaut.

## Contexte fourni par le user (facultatif)

$ARGUMENTS
