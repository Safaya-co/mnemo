# Handoff — état projet Mnemo

**Dernière mise à jour :** 2026-04-22 (session bug-fix freemium + cloze)
**Session :** fix isPro/JSON + rendu cloze liste/review — **DONE**

## Session en cours (2026-04-22)

### Fix freemium `Infinity`→`null`
- Diagnostic guidé : user Pro (`test@test.com`) voyait "Limite atteinte 20/" alors que l'API `/api/ai/usage` renvoyait correctement `{isPro: true, limit: -1, remaining: -1}`.
- **Cause** : `/api/ai/generate` retournait `limit = Infinity` pour les Pro → `JSON.stringify(Infinity)` = `"null"` → `setUsage` côté client écrasait l'état avec `{limit: null, remaining: null}` et perdait `isPro`. Calcul UI `!isPro && remaining <= 0` devenait `true`. Voir `memories/pitfalls.md`.
- **Fix** : helper `buildUsage()` dans `/api/ai/generate` qui renvoie toujours `{used, limit: -1|60, remaining, isPro}` sérialisable. Front `setUsage((prev) => ({...prev, ...response.usage}))` pour préserver les champs manquants.
- Tâche `Gate freemium IA` passée ✅ Done.

### Rendu cloze liste + blank surligné
- Nouvelle fn `clozeToQuestionHtml()` dans `packages/shared/src/utils/cloze.ts` : génère un HTML avec `<span class="cloze-blank">&nbsp;</span>` pour chaque trou, et échappe les caractères HTML du texte hors-cloze (anti-XSS).
- Règle CSS `.cloze-blank` dans `apps/web/src/app/globals.css` (fond jaune `#fef08a`, arrondi, largeur min 3em) — éviter le risque Tailwind JIT de pas scanner `packages/shared`.
- Appliquée dans `card-item.tsx` (liste du deck) et `review-session.tsx` (recto en phase front ET phase back). Verso inchangé (style `clozeToAnswer` + span vert existant).
- 4 tests unitaires ajoutés pour `clozeToQuestionHtml` (nominal, multi, XSS, sans cloze). 44/44 tests passent.
- Tâches `Rendu cloze dans la liste` + `Blank visuel surligné` passées ✅ Done.

### UX examens : liste par deck + briefing avec confirmation
- Nouvelle page `/deck/[id]/mock-exams/page.tsx` : liste des examens existants pour ce deck (nb QCM, fac MCC, date, nb tentatives, meilleur score). Actions par ligne : « Voir résultat » (si attempt complétée) + « Lancer / Repasser ».
- Composant client `GenerateNewExamButton` : bouton explicite pour générer un nouvel examen.
- `MockExamLauncher` devient un `<Link>` vers `/deck/[id]/mock-exams` (ne génère plus au clic).
- **Écran briefing obligatoire** : `/mock-exam/[examId]/page.tsx` ne crée plus l'attempt en SSR. Le composant `MockExamSession` a 2 phases (`briefing` / `playing`). En `briefing` : résumé (nb QCM, durée, matières couvertes, règles) + bouton « Commencer l'examen ». Le timer et l'attempt sont créés seulement au clic Commencer (via client Supabase, RLS-protégé).
- Le bouton « Annuler » du briefing ramène vers la liste des examens du deck (ou `/mock-exams` global).

### Navigation review back-only
- `review-session.tsx` : séparation `progressIdx` (curseur notation, avance seulement) et `viewIdx` (carte affichée, peut reculer). `isRevisiting = viewIdx < progressIdx`.
- Boutons "← Revoir précédente" (discret) en mode normal (front ou back) si `progressIdx > 0`.
- Bloc revisit dédié quand `isRevisiting=true` : affiche la carte en back + badge rating historique (`ratingsHistory: Record<cardId, ReviewRating>`) + ← / → / Reprendre.
- FSRS strictement préservé : `rate()` refuse si `isRevisiting=true`, impossible de sauter en avant, les appels updateCard/createReview ne se refont pas.

### V2.0 — Axe A (Examens blancs IA calibrés par fac) — 6/7 livrés
**Livré cette session :**
- Migration `supabase/migrations/20260422120000_mock_exams.sql` : col `users.faculty` + 4 tables (`mock_exams`, `_questions`, `_attempts`, `_answers`) + RLS complète.
- `packages/shared/constants/faculties.ts` : 18 facs PASS françaises avec règle MCC (`all-or-nothing` / `partial-no-penalty` / `partial-with-penalty`).
- `packages/shared/utils/mock-exam-scoring.ts` : logique de scoring pure + 12 tests unit.
- `services/gemini-proxy/main.py` : endpoint `/generate-mock-exam` avec structured output (5 items A-E, subject, explanation).
- Routes API Next : `/api/mock-exams/generate` (gate Pro, appelle proxy Python), `/api/mock-exams/[examId]/submit` (calcule score selon MCC, insère answers).
- Pages : `/mock-exam/[examId]` (session chronométrée), `/mock-exam/[examId]/result?attempt=...` (score + correction), `/mock-exams` (historique).
- UI : `MockExamLauncher` dans page deck (3 états : non-Pro → link pricing, no-faculty → link settings, OK → bouton violet), `FacultySetting` dans Settings.
- Tests : 57/57 passent (12 nouveaux pour scoring MCC).

**⚠️ Action requise user** : relancer le service `gemini-proxy` (port 8100) pour charger le nouvel endpoint `/generate-mock-exam`.

**Reste Axe A :** Mode annales commentées (P1, ☐ TODO) — scope distinct, reporté.

### Fix hydration mismatch `isClozeText`
- Symptôme : React hydration error sur `card-item.tsx:144`, SSR rendait le blank HTML mais client rendait le texte brut `{{c1::...}}` (ou l'inverse).
- Cause : `CLOZE_REGEX` avec flag `g` → `.test()` maintient `lastIndex` entre appels → résultat alterné true/false sur le même texte. Voir `memories/pitfalls.md`.
- Fix : `packages/shared/src/utils/cloze.ts` utilise un `CLOZE_TEST_REGEX` séparé sans flag `g` pour `isClozeText()`. Test de régression ajouté (3 appels successifs doivent tous renvoyer true). 45/45 tests passent.

### Bloc Paiement clôturé (100 % V1.0)
- Nouveau composant `apps/web/src/app/(app)/settings/subscription-section.tsx` (client) :
  - Si Pro → bandeau gradient indigo+purple « ✨ Compte Pro actif » + bouton « Gérer mon abonnement » qui POST `/api/stripe/portal` puis `window.location.href = data.url`.
  - Si Free → card grise « Compte Gratuit » + CTA Link vers `/pricing`.
- Intégré comme première section de `settings/page.tsx`.
- Audit `/pricing` : page déjà complète (2 colonnes, CTA, tableau comparatif 14 lignes, bouton « Non merci » ligne 224, footer réassurance). Tâche `Écran comparaison Gratuit vs Pro` passée ✅ Done sans modif.
- Tâches `Gestion abonnement` + `Écran comparaison Gratuit vs Pro` passées ✅ Done. **Le bloc V1.0 Paiement + Freemium est 100 % livré.**

### Révision ciblée sur sélection
- `/review/[deckId]/page.tsx` accepte désormais `?cards=id1,id2,...` dans `searchParams`. Si présent, `allCards` est filtré sur la sélection et le mode catch-up est désactivé (l'user a choisi explicitement sa liste).
- Bouton indigo « Réviser (N) » ajouté dans la toolbar de `cards-list.tsx`, à gauche du dropdown Déplacer. Clic → `router.push(/review/${deckId}?cards=...)`.
- `deckId` passé en prop à `CardsList` depuis `deck/[id]/page.tsx`.
- Typecheck + lint OK. Tâche `Révision ciblée` passée ✅ Done.

### Sélection multi + bulk delete + bulk move
- Nouvelles fns `deleteCards(client, ids[])` et `moveCardsToDeck(client, ids[], targetDeckId)` dans `packages/shared/src/api/cards.ts` (utilisent `.in('id', ids)`, no-op si liste vide).
- Nouveau composant `apps/web/src/app/(app)/deck/[id]/cards-list.tsx` (client) : gère `selectionMode: boolean` + `selectedIds: Set<string>`. Toolbar sticky quand `selectionMode=true` avec compteur + « Tout sélectionner » / `<select>` « Déplacer vers… » / « Supprimer (N) » / « Annuler ».
- `card-item.tsx` étendu avec props `selectionMode` / `selected` / `onToggleSelect`. En mode sélection : clic sur la carte toggle la sélection, checkbox visible à gauche, actions modifier/supprimer cachées.
- `deck/[id]/page.tsx` fetche désormais `getDecks(user.id)` pour passer `otherDecks` (tous sauf le deck courant) à `CardsList`.
- Confirmation via `window.confirm` (v1 simple). Après succès → `router.refresh()` pour recharger depuis le Server Component.
- Typecheck + lint OK. Tâches `Sélection multiple de cartes` + `Bulk delete` + `Bulk move to deck` passées ✅ Done.

## État V1.0 / V1.5

- **V1.5** : ✅ **100 % livrée**.
- **V1.0** : ✅ **Fonctionnellement livré.** Smoke test user passé (Paiement + Cartes + Review OK). Tâches restantes :
  - 🔄 **Bug fixes + polish final** (P0) — tâche continue
  - ⏸ **Rappel email hebdomadaire** (P1) — reporté post-V1 (pas de provider choisi)
  - ⏸ **Templates PASS anatomie/biochimie** (P1) — reportés (génération IA depuis PDF couvre le besoin pour l'instant)
  - ⏸ **Beta fermée PASS** (P0 × 2, P1 × 1) — reporté post-V1
- **V2.0+** : non démarré — prêt à attaquer.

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
- **2 services Python à lancer en dev** : `gemini-proxy` port **8100** + `stripe-proxy` port **8101**. Pas de double-check automatique de démarrage. Vérifier après démarrage : `curl localhost:8100/health` doit renvoyer `has_key`, `curl localhost:8101/health` doit renvoyer `has_stripe_key`. Si deux `has_key` ou deux `has_stripe_key` → mauvais service sur un port.
- **Hook Stop** sur `next_steps.md` : après modif code hors `.claude/`, il bloque si mtime `next_steps.md` > 5 min. Pour débloquer sans modif : `touch next_steps.md`.
- **Deux instances Supabase** (CLI local 54322 + Docker self-hosted 5433). Migrations Docker : voir `.claude/commands/supabase.md`.
- **Windows Git Bash sans admin** : `ln -s` crée des copies. Voir `memories/pitfalls.md`.
- **Avant commit** : les skills Stripe sont en `.claude/skills/` (gitignored) → pas de souci. `.agents/skills/` + `skills-lock.json` seront committés.
