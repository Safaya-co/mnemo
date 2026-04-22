# Mémoires projet Mnemo

Système de mémoire **dans le repo** pour que chaque session Claude (ou dev humain) reprenne avec le contexte complet sans le redécouvrir.

## Fichiers

| Fichier | Contenu | Quand mettre à jour |
|---|---|---|
| [handoff.md](handoff.md) | État actuel du projet : ce qui vient d'être fait, ce qui est en cours, ce qui bloque. **Lire en premier à chaque nouvelle session.** | À la fin de chaque session significative. Réécrit à chaque fois (pas append-only). |
| [decisions.md](decisions.md) | Décisions d'architecture et produit prises, avec leur "pourquoi". Append-only : on n'efface pas, on ajoute. | Dès qu'une décision non triviale est prise (scope, stack, pattern). |
| [pitfalls.md](pitfalls.md) | Pièges découverts (bugs obscurs, comportements Windows, quirks d'outils). Append-only. | Dès qu'on tombe sur un piège qu'on ne veut pas redécouvrir. |

## Règles

1. **Handoff doit rester court** — 50-80 lignes max. Si ça déborde, synthétise ou déplace vers `decisions.md`/`pitfalls.md`.
2. **Décisions et pièges sont append-only** — on ajoute en haut avec la date (`## 2026-04-22 — Titre`). On ne réécrit pas l'histoire.
3. **Ne pas dupliquer `CLAUDE.md`** — ce fichier décrit la stack, les conventions et les principes produit (stable). `memories/` décrit **l'état en cours** et **ce qu'on a appris chemin faisant** (volatile).
4. **Ne pas dupliquer `next_steps.md`** — le roadmap produit vit là-bas, avec des cases à cocher. `memories/handoff.md` raconte juste où on en est dans le flow de travail courant.

## Convention

Pour toute nouvelle session Claude sur ce projet :

1. Lire `CLAUDE.md` (stack/principes — toujours valable)
2. Lire `memories/handoff.md` (état actuel)
3. Scanner `memories/pitfalls.md` pour les pièges connus
4. Puis seulement commencer à coder
