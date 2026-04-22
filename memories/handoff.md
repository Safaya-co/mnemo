# Handoff — état projet Mnemo

**Dernière mise à jour :** 2026-04-22 (fin de session Stripe)
**Session :** Stripe setup + refacto Next.js en proxy — **DONE**

## État V1.0 / V1.5

- **V1.5** : ✅ **100 % livrée** (explain panel + ancrage source + hypercorrection + détection fatigue + sessions configurables + rétention cible + résumé post-session).
- **V1.0** : restent en ☐/🔄 TODO :
  - 🔄 **Bug fixes + polish final** (P0)
  - ☐ **Rappel email hebdomadaire** (P1)
  - ☐ **Templates PASS anatomie / biochimie** (P1)
  - 🔄 **Gestion abonnement** (P1, Stripe) — route portal livrée, manque le bouton UI Settings
  - ⏸ **Beta fermée PASS** (P0 × 2, P1 × 1) — mis en pause par le user
- **V2.0+** : non démarré.

## Ce qui vient d'être fait (session 2026-04-22)

### Stripe end-to-end livré

- **Service Python `services/stripe-proxy/`** (FastAPI port 8101) : endpoints `/checkout`, `/portal`, `/webhook`, `/health`. Utilise SDK `stripe` Python + `supabase` service_role pour updates DB. Pattern cohérent avec `services/gemini-proxy/` port 8100.
- **Routes Next.js refactées en mince proxy :**
  - `apps/web/src/app/api/stripe/checkout/route.ts` → POST vers `http://localhost:8101/checkout` (garde auth Supabase)
  - `apps/web/src/app/api/stripe/portal/route.ts` → NOUVEAU, POST vers `http://localhost:8101/portal`
  - `apps/web/src/app/api/stripe/webhook/route.ts` → SUPPRIMÉ (Stripe tape directement Python via `stripe listen --forward-to localhost:8101/webhook`)
  - `apps/web/src/lib/stripe/server.ts` → SUPPRIMÉ
  - Dép `stripe` retirée de `apps/web/package.json`
- **Env vars Stripe centralisées dans `.env` racine** : `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRO_PRICE_ID`, `NEXT_PUBLIC_SITE_URL`, `STRIPE_PROXY_URL` (optionnel, default `http://localhost:8101`).
- **Health check OK** : `curl http://localhost:8101/health` renvoie `{"status":"ok","has_stripe_key":true,"has_webhook_secret":true,"has_price_id":true,"has_supabase":true}`.
- **Typecheck + lint clean** côté web.

### Outillage méta

- **Skill `/next-steps` + hook Stop** (`.claude/commands/next-steps.md` + `.claude/hooks/check-next-steps.sh`) force la MAJ de `next_steps.md` après chaque traitement non trivial.
- **Système de mémoire projet** créé dans `memories/` avec `README.md`, `handoff.md`, `decisions.md`, `pitfalls.md`.
- **Skills Stripe** (`stripe-best-practices`, `stripe-projects`, `upgrade-stripe`) installés via skills-lock, source dans `.agents/skills/` (committée), `.claude/skills/` gitignored.

### V1.5 (cochées cette session après découverte qu'elles étaient déjà codées)

Hypercorrection boost, tracking temps de réponse, détection réponses réflexes, suggestion d'arrêt bienveillante, taux Su anormalement élevé, résumé post-session enrichi, rétention cible ajustable, sessions configurables, ancrage source (UI livrée dans ExplainPanel).

## En attente — côté USER

1. **Commit** tout ce qu'on vient de faire (service Python, refacto Next.js, memories/, fix webhook `StripeObject.get()`, skills Stripe). La liste exacte : `git status` affiche encore beaucoup de non committé.
2. **Décider** du prochain chantier : clore le bloc Paiement + Freemium V1.0 (bouton Settings portal, vérif /pricing, gate freemium UI) ou basculer V2.0 (sélection fac, QCM IA, Page Cours).

## Récemment livré (fin de session Stripe, 2026-04-22)

- ✅ Checkout end-to-end testé : paiement `4242 4242 4242 4242` → webhook `customer.subscription.created` + `checkout.session.completed` → DB user passe en `subscription_plan='pro'`.
- ✅ Bug `StripeObject.get()` → `AttributeError` corrigé (helper `_to_dict()` qui convertit via `to_dict_recursive()`).
- ✅ PGRST301 sur Supabase corrigé (service_role key CLI vs Docker).

## En attente — côté CLAUDE (si user demande)

- **Bouton "Gérer mon abonnement"** dans l'écran Settings qui appelle `POST /api/stripe/portal` et redirige vers l'URL renvoyée. Termine la tâche P1 "Gestion abonnement".
- **Gate freemium IA** UI (compteur + message upgrade dans la génération IA) — backend déjà en place.
- **Écran comparaison Gratuit vs Pro** — la page `/pricing` existe déjà, à vérifier si complète.

## Contexte transverse à garder à l'esprit

- **Focus web uniquement** (consigne user répétée). Ne pas toucher `apps/mobile/`.
- **`stripe listen` doit tourner en permanence en dev** — sans lui, aucun event n'arrive au service Python. Le `whsec_` affiché ne change pas entre redémarrages tant qu'on ne refait pas `stripe login`.
- **2 services Python à lancer en dev** : `gemini-proxy` port 8000 + `stripe-proxy` port 8101. Pas de double-check automatique de démarrage.
- **Hook Stop** sur `next_steps.md` : après modif code hors `.claude/`, il bloque si mtime `next_steps.md` > 5 min. Pour débloquer sans modif : `touch next_steps.md`.
- **Deux instances Supabase** (CLI local 54322 + Docker self-hosted 5433). Migrations Docker : voir `.claude/commands/supabase.md`.
- **Windows Git Bash sans admin** : `ln -s` crée des copies. Voir `memories/pitfalls.md`.
- **Avant commit** : les skills Stripe sont en `.claude/skills/` (gitignored) → pas de souci. `.agents/skills/` + `skills-lock.json` seront committés.
