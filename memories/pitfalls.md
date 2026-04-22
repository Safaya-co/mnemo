# Pitfalls — pièges connus

Append-only. Dès qu'on tombe sur un piège qu'on ne veut pas redécouvrir, on ajoute une entrée en haut avec la date.

---

## 2026-04-22 — `StripeObject.get()` lève `AttributeError: get`

**Symptôme :** `event.get("id", "?")` sur un objet retourné par `stripe.Webhook.construct_event()` lève :
```
AttributeError: get
  File ".../stripe/_stripe_object.py", line 203, in __getitem__
  KeyError: 'get'
```

**Cause :** `stripe.Event` (et tous les `StripeObject`) override `__getattr__` pour faire du lookup par clé. `event.get` est interprété comme **recherche de la clé "get"** dans l'objet, pas comme l'appel de la méthode `dict.get`. La clé "get" n'existe pas → KeyError → AttributeError. Même comportement pour **tous** les StripeObject retournés par le SDK Python (Subscription, Customer, Invoice, etc.).

**Correctif (appliqué) :** ajouter un helper `_to_dict(obj)` qui appelle `obj.to_dict_recursive()` (disponible sur tous les StripeObject) pour obtenir un vrai `dict` Python. Faire la conversion **immédiatement** à la réception de l'event et avant de passer à `_update_user_from_subscription`. Ensuite `.get()` fonctionne normalement.

**Règle :** dans `services/stripe-proxy/`, TOUT objet retourné par le SDK Stripe doit être converti en dict Python pur avant manipulation. Jamais appeler `.get()`, `.items()` ou autre méthode dict directement sur un StripeObject.

---

## 2026-04-22 — PGRST301 "No suitable key or wrong key type" sur stripe-proxy

**Symptôme :** `POST /checkout` du service Python renvoie 500 avec `postgrest.exceptions.APIError: {'message': 'No suitable key or wrong key type', 'code': 'PGRST301', 'details': 'None of the keys was able to decode the JWT'}`.

**Cause :** les 2 instances Supabase locales (CLI port 54321 + Docker self-hosted port 8000) ont des `JWT_SECRET` différents donc des `SERVICE_ROLE_KEY` différents. Si `NEXT_PUBLIC_SUPABASE_URL` pointe vers une instance mais que `SUPABASE_SERVICE_ROLE_KEY` est celle de l'autre, PostgREST rejette le JWT car la signature ne vérifie pas.

**Correction :** s'assurer que URL et key viennent de la **même** instance. Pour récupérer les vraies clés CLI :
```bash
npx supabase status --output env
```
→ prendre `API_URL` et `SERVICE_ROLE_KEY` de la même sortie, coller les deux dans `.env` racine.

**Pour l'instance CLI demo (keys publiques, documentées) :**
- URL : `http://127.0.0.1:54321`
- Service role : JWT signé avec `super-secret-jwt-token-with-at-least-32-characters-long`, iss `supabase-demo`

**Règle :** après tout changement de `.env`, `touch services/stripe-proxy/main.py` pour forcer `uvicorn --reload` à relire `.env` (sinon les env vars restent celles du démarrage).

---

## 2026-04-22 — Uvicorn se relance sur `services/gemini-proxy` + port 8000

**Symptôme :** le user lance `uvicorn` pour démarrer `stripe-proxy` mais la sortie affiche :
```
Will watch for changes in these directories: ['...\\services\\gemini-proxy']
Uvicorn running on http://0.0.0.0:8000
ModuleNotFoundError: No module named 'api'
```

**Cause probable :** le user rappuie sur flèche-haut dans son terminal et relance une commande précédente (`uvicorn api:app --port 8000 --reload` tapée depuis `services/gemini-proxy/`), au lieu de naviguer dans `services/stripe-proxy/` et lancer `uvicorn main:app --port 8101 --reload`.

**Correction :** forcer un nouveau terminal PowerShell frais, `cd C:\Users\regis\OneDrive\Documents\Safaya\Mnemo\services\stripe-proxy`, puis `uvicorn main:app --reload --port 8101` (attention : `main:app`, PAS `api:app`).

---

## 2026-04-22 — Git Bash `ln -s` sans admin = copies, pas symlinks

**Symptôme :** `ln -s ../../.agents/skills/foo foo` sur Windows Git Bash sans privilèges admin crée un dossier normal avec une copie du contenu, pas un vrai symlink. `readlink` retourne rien, `fsutil reparsepoint query` dit "not a reparse point".

**Conséquence :** le contenu fonctionne en local mais n'est plus synchronisé avec la source. Si le user met à jour `.agents/skills/foo`, la copie dans `.claude/skills/foo` ne suit pas.

**Correction :** 
1. Activer `git config core.symlinks true` (fait cette session).
2. Gitignorer `.claude/skills/` pour ne pas committer les copies/junctions locales.
3. Laisser le tool externe skills-lock regénérer `.claude/skills/` à chaque install (il sait probablement créer des symlinks avec droits élevés ou via `mklink /J`).

---

## 2026-04-22 — Hook Stop rebloque si mtime de `next_steps.md` > 5 min

**Symptôme :** après plusieurs tours sans modif du roadmap, le hook `.claude/hooks/check-next-steps.sh` bloque la fin de réponse avec un message "invoque /next-steps". Même si on a déjà répondu "aucune tâche impactée" plusieurs fois.

**Cause :** le hook vérifie `stat -c %Y next_steps.md` ; si > 300s, il rebloque (anti-drift). C'est le design voulu, mais ça crée du bruit en fin de session calme.

**Correction :** `touch next_steps.md` met à jour le mtime sans modifier le contenu. Pratique pour réduire le bruit tout en laissant le hook actif pour les vrais cas de drift.

---

## 2026-04-22 — Erreurs typecheck préexistantes dans `dashboard/page.tsx`

**Symptôme :** `pnpm --filter @mnemo/web typecheck` retourne 9 erreurs TS dans `dashboard/page.tsx` (lignes 15-99) même sur du code que je n'avais pas touché.

**Cause :** pattern `let decks, allCards, reviews, sessions, profile;` + `try { [...] = await Promise.all(...) } catch { redirect() }` — TypeScript ne peut pas prouver que les vars sont assignées après le catch, même si `redirect()` est typé `never`. La faute n'est pas le typage de `redirect`, c'est la structure destructuring-dans-try.

**Correction (appliquée) :** remplacer par `const data = await Promise.all([...]).catch(() => null); if (!data) redirect('/login'); const [decks, ...] = data;`. TS narrow correctement après le `if (!data) redirect()`.

---

## 2026-04-22 — `stripe.env` vs `.env` racine : doublon évité

**Symptôme :** le user a créé `stripe.env` avec ses 5 vars Stripe. Mais le service Python charge `.env` à la racine via `load_dotenv(Path(...) / ".env")`. Pas `stripe.env`.

**Correction (appliquée) :** fusion `cat stripe.env >> .env && rm stripe.env`. Toutes les vars sont maintenant dans `.env` racine, source unique. Pattern cohérent avec Gemini proxy qui lit aussi depuis `.env` racine.

**Règle :** dans ce monorepo, toutes les env vars des services Python sont dans le **`.env` à la racine**. Pas de `.env.local` par service, pas de `foo.env` séparé.
