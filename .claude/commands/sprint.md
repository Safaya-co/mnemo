Prépare le sprint : $ARGUMENTS

## Instructions

1. Lis le planning dans @docs/planning.md
2. Identifie les user stories assignées à ce sprint dans @docs/user-stories.md
3. Pour chaque story, liste :
   - Les fichiers à créer ou modifier
   - Les migrations DB nécessaires
   - Les dépendances inter-stories (quel ordre d'implémentation)
   - L'estimation en soirées de dev (1 soirée = ~3h)
4. Propose un ordre d'implémentation qui minimise les blocages entre devs
5. Identifie les risques techniques et les inconnues

## Format de sortie

Pour chaque story :
```
### US-XXX — [titre court]
- Fichiers : [liste]
- Migration : oui/non
- Dépend de : US-YYY (si applicable)
- Estimation : X soirées
- Owner suggéré : Dev N
- Risque : [description si applicable]
```
