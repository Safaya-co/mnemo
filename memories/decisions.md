# Décisions — architecture & produit

Append-only. On ajoute en haut avec la date. On ne réécrit pas les anciennes décisions — si on change d'avis, on ajoute une nouvelle entrée qui explique pourquoi.

---

## 2026-04-22 — Système de mémoire projet dans `memories/`

**Décision :** créer un dossier `memories/` à la racine avec `handoff.md`, `decisions.md`, `pitfalls.md` + `README.md` comme guide.

**Pourquoi :** les sessions Claude démarrent à froid et redécouvrent le contexte à chaque fois, ce qui coûte des allers-retours inutiles. `CLAUDE.md` décrit la stack stable, `next_steps.md` le roadmap produit ; il manquait un endroit pour **l'état en cours** + **les décisions prises** + **les pièges appris**.

**Comment l'appliquer :** à chaque fin de session significative, réécrire `handoff.md` avec l'état courant. Append `decisions.md` pour toute décision non triviale. Append `pitfalls.md` pour tout piège rencontré.

---

## 2026-04-22 — Service Stripe en Python FastAPI (pattern Gemini)

**Décision :** la logique Stripe (Checkout Session, Customer Portal, webhook handling) vit dans `services/stripe-proxy/` (FastAPI port 8101), pas dans les routes Next.js.

**Pourquoi :** le user veut isoler les services tiers côté Python comme c'est déjà fait pour Gemini (`services/gemini-proxy/` port 8100). Avantages : SDK Stripe Python plus simple, testable indépendamment, Next.js redevient "front + passerelle auth", déploiement séparé possible.

**Comment l'appliquer :** Next.js `/api/stripe/checkout` devient un mince proxy qui auth l'user via Supabase puis POST sur `http://localhost:8101/checkout`. Stripe envoie les webhooks directement au service Python via `stripe listen --forward-to localhost:8101/webhook`. Le service Python fait les updates DB via `SUPABASE_SERVICE_ROLE_KEY`.

---

## 2026-04-22 — Ancrage source V1.5 : scope minimal (pas de viewer PDF)

**Décision :** l'ancrage source V1.5 se limite à afficher `source_text` + `source_page` dans `ExplainPanel`. Pas de viewer PDF, pas de lien cliquable vers le passage exact.

**Pourquoi :** le viewer PDF est prévu en V2.0 ("Page Cours"). Livrer le scope complet en V1.5 aurait demandé de stocker les PDF dans R2, écrire un composant viewer, gérer le surlignage → plusieurs jours de dev. Le scope minimal (extrait + n° page) est 30 min de dev et couvre 80 % de la valeur : l'étudiant peut rouvrir son cours à la bonne page pour relire.

**Comment l'appliquer :** `source_text` + `source_page` sont déjà en base (migration `20260417170000_card_source.sql`) et utilisés en coulisse par le prompt IA. L'API `/api/ai/explain` les expose maintenant dans la réponse, et `ExplainPanel` les affiche dans un bloc stylé indigo sous l'explication.

---

## 2026-04-22 — Stripe et betas PASS mis en pause (puis Stripe repris)

**Décision :** au début de la session, le user a explicitement mis en pause le bloc "Paiement + Freemium" et le bloc "Beta fermée PASS" dans `next_steps.md`. Les tâches restent en ☐ TODO malgré que du code Stripe existait déjà.

**Pourquoi :** focus launch minimum, pas encore de compte Stripe, pas de temps pour recruter une beta.

**Évolution :** le user a repris Stripe en fin de session après création du compte Stripe en mode test. Le bloc "Beta fermée PASS" reste en pause.

**Comment l'appliquer :** ne pas cocher les tâches `Intégration Stripe`, `Gate freemium IA`, `Écran comparaison Gratuit vs Pro`, `Gestion abonnement` tant que le service Python n'est pas branché end-to-end et testé. Les 4 tâches "Beta fermée PASS" (`Recruter 5-10 étudiants`, `Sessions d'observation`, `Boucle feedback`) restent intouchées.

---

## 2026-04-22 — `.claude/skills/` gitignored, `.agents/skills/` committé

**Décision :** la source de vérité des skills Claude est `.agents/skills/` + `skills-lock.json` (committés). Le dossier `.claude/skills/` est gitignored — il est regénéré localement par le tool skills-lock.

**Pourquoi :** sur Windows sans admin, Git Bash ne peut pas créer de vrais symlinks → le dossier `.claude/skills/` contient soit des copies soit des junctions NTFS, non portables en git. Committer juste `.agents/skills/` évite la duplication et les symlinks cassés chez les co-devs.

**Comment l'appliquer :** au clone du repo, chaque dev doit relancer son tool skills-lock pour regénérer `.claude/skills/`. Cette étape peut être ajoutée à un script `postinstall` ou documentée dans le README plus tard.
