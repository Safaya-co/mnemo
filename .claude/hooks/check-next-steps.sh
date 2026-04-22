#!/bin/bash
# Stop hook : force Claude a mettre a jour next_steps.md apres un traitement final.
#
# Logique :
#   1. Lit le JSON d'entree sur stdin.
#   2. Si stop_hook_active=true -> on sort (evite une boucle infinie).
#   3. Sinon, verifie si la session a modifie des fichiers (via git status) qui
#      ne sont ni next_steps.md ni des fichiers de config .claude/.
#   4. Si oui ET que next_steps.md n'a pas ete touche dans les 5 dernieres
#      minutes, on renvoie un JSON qui bloque la fin de reponse et demande
#      a Claude d'invoquer le skill /next-steps.

set -u

input=$(cat)

# 1. Anti-boucle : si le hook s'est deja declenche pour cette reponse, stop.
if printf '%s' "$input" | grep -q '"stop_hook_active"[[:space:]]*:[[:space:]]*true'; then
  exit 0
fi

# 2. Se placer dans le repo (CLAUDE_PROJECT_DIR est injecte par Claude Code).
cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0

# Pas un repo git -> on ne peut rien verifier, on sort.
git rev-parse --git-dir >/dev/null 2>&1 || exit 0

# 3. Lister les fichiers modifies hors next_steps.md et .claude/
changed=$(git status --porcelain 2>/dev/null \
  | awk '{print $2}' \
  | grep -v -E '^(next_steps\.md|\.claude/)' \
  | head -1)

# Rien de substantiel modifie -> pas de nag.
if [ -z "$changed" ]; then
  exit 0
fi

# 4. Si next_steps.md a deja ete touche recemment (< 5 min), on considere
#    que Claude a fait le travail -> on laisse passer.
if [ -f next_steps.md ]; then
  now=$(date +%s)
  mtime=$(stat -c %Y next_steps.md 2>/dev/null || stat -f %m next_steps.md 2>/dev/null || echo 0)
  if [ -n "$mtime" ] && [ "$mtime" -gt 0 ]; then
    age=$((now - mtime))
    if [ "$age" -lt 300 ]; then
      exit 0
    fi
  fi
fi

# 5. Bloquer et demander a Claude de faire le travail.
#    decision=block force Claude a repondre au "reason" avant de conclure.
printf '%s' '{"decision":"block","reason":"Avant de conclure ce traitement : invoque le skill /next-steps pour (1) mettre a jour next_steps.md avec les taches reellement terminees pendant cette conversation, et (2) proposer au user les 3-5 prochaines etapes prioritaires. Cette consigne vient du hook Stop configure dans .claude/settings.json. Si aucune tache de next_steps.md n est impactee, dis-le explicitement et passe directement aux prochaines etapes."}'
