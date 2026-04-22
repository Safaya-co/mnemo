# Mnemo — Roadmap web V1.0 → V4.0

**De la beta flashcards à l'OS de l'étudiant (focus web)**

6 versions · Priorisé P0/P1/P2

*Confidentiel — usage interne · Avril 2026*

> Focus exclusif sur la partie web. La roadmap mobile sera confiée à un dev externe plus tard.
> Document fusionné à partir de `Next_step_2.md` et `Next_step_3.md`, avec validation des tâches déjà implémentées.

---

## V1.0 — MVP Launch

> App web fonctionnelle end-to-end · ETA : S20

*Le core loop est jouable : un étudiant uploade un PDF, obtient des cartes, révise avec FSRS v6, voit sa progression, et revient après une pause sans être puni.*

### 🏗️ Finaliser le MVP

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ✅ | **Landing page publique** *— Next.js — SEO, waitlist email, screenshots, CTA* | **P0** | ✅ Done |
| 🔄 | **Bug fixes + polish final** *— Edge cases, crash reports, performance audit* | **P0** | 🔄 WIP |
| ✅ | **Tests E2E Playwright (web)** *— Auth redirect, smoke tests* | **P1** | ✅ Done |
| ✅ | **CI GitHub Actions** *— Typecheck, lint, test, Docker build, E2E* | **P0** | ✅ Done |
| ✅ | **Docker build web** *— Image standalone Next.js testée en production* | **P0** | ✅ Done |

### 🚀 Onboarding (< 60 secondes)

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ✅ | **Flow onboarding web** *— Matière → objectif quotidien → date d'examen → deck démo → dashboard* | **P0** | ✅ Done |
| ✅ | **Deck démo par matière** *— Médecine, Droit, Langues, Sciences — 5 cartes chacun* | **P0** | ✅ Done |
| ✅ | **Session test sans compte** *— Pattern Duolingo : valeur avant inscription (US-003)* | **P1** | ✅ Done |

### 💳 Paiement + Freemium

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ✅ | **Intégration Stripe (web)** *— Service Python `stripe-proxy` (FastAPI 8101) + routes Next.js proxy (checkout + portal) + webhooks via `stripe listen`. Testé end-to-end : paiement `4242` → user passe en `pro` dans la DB* | **P0** | ✅ Done |
| ✅ | **Gate freemium IA** *— 60 cartes IA/mois en gratuit (RPC `count_ai_cards_this_month` + `is_pro_user`), compteur + bandeau Pro dans `generate-cards-form`. Fix 2026-04-22 : `Infinity` en JSON devenait `null` et corrompait le state Pro côté UI* | **P0** | ✅ Done |
| ✅ | **Écran comparaison Gratuit vs Pro** *— Page `/pricing` : 2 colonnes 0€/4.99€ avec CTA, bullets features, tableau comparatif détaillé 14 lignes, bouton « Non merci, je préfère rester gratuit » visible, footer Stripe/remboursement 30j* | **P0** | ✅ Done |
| ✅ | **Gestion abonnement** *— Nouveau composant `SubscriptionSection` dans Settings : badge Pro actif + bouton « Gérer mon abonnement » qui POST `/api/stripe/portal` puis redirige vers Customer Portal. Pour Free : badge Gratuit + CTA `/pricing`* | **P1** | ✅ Done |

### 🔙 Navigation session review (UX)

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ✅ | **Retour en arrière pendant la review** *— Navigation vers cartes déjà notées en lecture seule (front+back affichés + badge rating). Boutons ← / → / « Reprendre ». Impossible de sauter des cartes non notées. FSRS pas re-déclenché (intégrité préservée)* | **P1** | ✅ Done |

### 📇 Gestion des cartes (cloze + bulk)

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ✅ | **Rendu cloze dans la liste des cartes** *— `card-item.tsx` utilise `clozeToQuestionHtml` + `dangerouslySetInnerHTML` pour rendre le front des cartes cloze avec un blank visuel au lieu de `{{c1::...}}` brut* | **P0** | ✅ Done |
| ✅ | **Blank visuel surligné au lieu de `[...]`** *— Nouvelle fn `clozeToQuestionHtml` dans `packages/shared/utils/cloze` : produit un `<span class="cloze-blank">&nbsp;</span>` (règle CSS dans `globals.css`, fond jaune). Échappe HTML hors-cloze pour éviter XSS. Utilisée dans review-session.tsx + card-item.tsx. 4 tests unitaires* | **P1** | ✅ Done |
| ✅ | **Sélection multiple de cartes** *— Nouveau composant `cards-list.tsx` (client) avec state `selectedIds`. `card-item.tsx` accepte `selectionMode`/`selected`/`onToggleSelect`. Toolbar sticky avec « Tout sélectionner » / « Annuler »* | **P0** | ✅ Done |
| ✅ | **Bulk delete** *— Fonction `deleteCards(client, ids[])` dans `packages/shared/api/cards`. Bouton rouge « Supprimer (N) » avec confirm natif + refresh router* | **P0** | ✅ Done |
| ✅ | **Bulk move to deck** *— Fonction `moveCardsToDeck(client, ids[], targetDeckId)` dans `packages/shared/api/cards`. Toolbar `cards-list` : `<select>` stylé listant les autres decks (avec icon), confirm natif avant move + `router.refresh()`* | **P1** | ✅ Done |
| ✅ | **Révision ciblée** *— Route `/review/[deckId]?cards=id1,id2,...` filtre `allCards` sur la sélection (skip catch-up). Bouton indigo « Réviser (N) » dans la toolbar de `cards-list.tsx` → `router.push`* | **P1** | ✅ Done |

### 🔔 Anti-abandon

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ✅ | **Écran de retour après absence** *— Message chaleureux + session courte 10 min proposée (US-070)* | **P0** | ✅ Done |
| ✅ | **Réintroduction progressive** *— J1→J5 augmentation graduelle avant retour au flux normal* | **P0** | ✅ Done |
| ⏸ | **Rappel email hebdomadaire** *— Email bienveillant si inactivité > 5j (option opt-out). **Reporté post-V1** (même logique que la beta PASS, pas encore de provider email choisi)* | **P1** | ⏸ Paused |

### 🧪 Beta fermée PASS

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Recruter 5-10 étudiants PASS** *— Via groupes Discord/Telegram des facs cibles* | **P0** | ☐ TODO |
| ☐ | **Sessions d'observation** *— 5 sessions observées (screen recording + entretien)* | **P1** | ☐ TODO |
| ☐ | **Boucle feedback → itération** *— Cycle hebdo : feedback → priorisation → fix → déploiement* | **P0** | ☐ TODO |

### 🩺 Templates PASS

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ⏸ | **Templates anatomie pré-configurés** *— Deck démo anatomie avec image occlusion basique. **Reporté** : la génération IA depuis PDF couvre ce besoin (le user upload son PDF de cours)* | **P1** | ⏸ Paused |
| ⏸ | **Templates biochimie** *— Deck démo cloze sur les voies métaboliques principales. **Reporté** : même raison (génération IA depuis PDF)* | **P1** | ⏸ Paused |

---

## V1.5 — Quick wins post-PMF

> Différenciateurs UX à faible coût de dev · ETA : +4-6 semaines après V1

*Features qui transforment chaque échec de mémorisation en moment d'apprentissage. Peu coûteuses en dev, impact UX disproportionné.*

### 🧠 Tuteur contextuel « Explique-moi »

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ✅ | **Bouton « Pourquoi ? » après un Pas su** *— Explication IA de 3-5 lignes grounded dans le cours source* | **P0** | ✅ Done |
| ✅ | **Ancrage source** *— Extrait du cours + n° page affichés dans l'ExplainPanel (lien cliquable vers PDF reporté en V2.0 avec le viewer)* | **P0** | ✅ Done |
| ✅ | **Hypercorrection boost** *— Si l'étudiant était confiant mais s'est trompé → explication renforcée + carte marquée prioritaire* | **P1** | ✅ Done |

### ⚡ Détection de fatigue cognitive

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ✅ | **Tracking temps de réponse** *— Mesure le temps entre affichage réponse et clic sur bouton* | **P0** | ✅ Done |
| ✅ | **Détection de réponses réflexes** *— Si temps < 1s pendant 5+ cartes → alerte douce* | **P0** | ✅ Done |
| ✅ | **Suggestion d'arrêt bienveillante** *— « Ta concentration baisse — reprends demain matin ? »* | **P0** | ✅ Done |
| ✅ | **Tracking taux Su anormalement élevé** *— Si > 95% Su sur 20+ cartes → suggestion de passer en mode quiz* | **P1** | ✅ Done |

### 📊 Améliorations dashboard

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ✅ | **Objectif quotidien configurable** *— Slider 10/20/30/50 cartes, jauge sur l'écran d'accueil* | **P0** | ✅ Done |
| ✅ | **Sessions configurables** *— 5 / 15 / 25 min avec estimation du nombre de cartes* | **P1** | ✅ Done |
| ✅ | **Résumé post-session enrichi** *— Cartes, % correct, XP, prochaine session recommandée* | **P1** | ✅ Done |
| ✅ | **Rétention cible ajustable** *— Slider 80-95%, suggestion par défaut à 85% (Wilson 2019) pour sprints intensifs* | **P1** | ✅ Done |

### 🔐 Auth complète

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ✅ | **Google SSO** *— Supabase OAuth côté web* | **P0** | ✅ Done |
| ✅ | **Apple SSO** *— Web (Supabase OAuth)* | **P0** | ✅ Done |
| ✅ | **Page profil web** *— Heatmap 12 semaines, bar chart 7 jours, rétention, maîtrise, sessions* | **P1** | ✅ Done |

---

## V2.0 — Learning App

> Au-delà des flashcards · Examens blancs + Coach + Promo · ETA : +3-4 mois après V1

*Mnemo passe de « app de flashcards avec de l'IA » à « plateforme d'apprentissage complète ». Les examens blancs calibrés par fac, le coach adaptatif, et les decks de promo sont les 3 features qui créent un moat réel.*

### 📝 Examens blancs IA calibrés par fac

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ✅ | **Sélection de la fac** *— Migration `20260422120000_mock_exams.sql` (col `users.faculty` + tables `mock_exams`/`_questions`/`_attempts`/`_answers` + RLS). Liste `FACULTIES` (18 facs PASS françaises + Autre) dans `packages/shared/constants/faculties.ts` avec règle MCC par fac. Composant `FacultySetting` dans Settings.* | **P0** | ✅ Done |
| ✅ | **Génération QCM IA** *— Nouvel endpoint `/generate-mock-exam` dans `services/gemini-proxy` (structured output 5 items A-E, multi-correct). Route Next `/api/mock-exams/generate` gate Pro, concat les cartes du deck comme source, insère exam + questions* | **P0** | ✅ Done |
| ✅ | **Calibrage MCC par fac** *— 3 règles dans `packages/shared/constants/faculties.ts` : `all-or-nothing` / `partial-no-penalty` / `partial-with-penalty`. Fonction `scoreQuestion` + `scoreExam` dans `packages/shared/utils/mock-exam-scoring.ts` (12 tests unit)* | **P0** | ✅ Done |
| ✅ | **Mode examen chronométré** *— Composant `MockExamSession` : timer global avec auto-submit à 0, 1 QCM par écran, multi-select A-E, bouton « Question suivante » sans retour, bouton « Terminer » à la dernière* | **P0** | ✅ Done |
| ✅ | **Analyse post-examen par UE** *— Page `/mock-exam/[examId]/result?attempt=...` : score global coloré, bars chart par matière, correction détaillée (tes réponses / bonnes / explication IA)* | **P0** | ✅ Done |
| ✅ | **Historique d'examens blancs** *— Page `/mock-exams` : liste des examens avec meilleur score + nb tentatives, boutons « Voir résultat » / « Repasser »* | **P1** | ✅ Done |
| ☐ | **Mode annales commentées** *— Upload annales PDF → IA identifie thèmes récurrents → cartes ciblées automatiquement. Reporté (scope distinct, nécessite parser PDF annales)* | **P1** | ☐ TODO |

### 🎯 Mnemo Coach — Planning adaptatif

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Plan du jour personnalisé** *— Chaque matin : X min biochimie + Y min anatomie + Z quiz, basé sur FSRS + date examen* | **P0** | ☐ TODO |
| ☐ | **Recalcul en temps réel** *— Si l'étudiant fait 15 min au lieu de 45 → replanification pour demain* | **P0** | ☐ TODO |
| ☐ | **Suggestions « implementation intentions »** *— « Révise la biochimie à 18h pendant 20 min » — basé sur les habitudes détectées* | **P1** | ☐ TODO |
| ☐ | **Vue semaine / mois** *— Calendrier avec les sessions planifiées et les jalons avant l'examen* | **P1** | ☐ TODO |
| ☐ | **Indicateur de préparation enrichi** *— Radar chart par matière + projection « si tu continues ce rythme → X% prêt »* | **P0** | ☐ TODO |

### 👥 Decks de promo (intelligence collective)

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Création de groupe / promo** *— L'étudiant crée ou rejoint sa promo (lien d'invitation)* | **P0** | ☐ TODO |
| ☐ | **Partage de deck avec la promo** *— 1 clic pour partager un deck généré avec son groupe* | **P0** | ☐ TODO |
| ☐ | **Votes qualité par carte** *— Chaque utilisateur peut voter utile / pas utile / erreur sur chaque carte* | **P0** | ☐ TODO |
| ☐ | **Auto-amélioration des decks** *— Cartes avec taux d'échec anormal → flaggées et reformulées par l'IA* | **P1** | ☐ TODO |
| ☐ | **Deck « best of promo »** *— Les cartes les mieux notées remontent — curation algorithmique* | **P1** | ☐ TODO |
| ☐ | **Feed d'activité du groupe** *— Qui a révisé quoi, streak du groupe, nouveaux decks partagés* | **P2** | ☐ TODO |

### 🎓 Cours inversé — « Enseigne à l'IA »

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Mode « Explique-moi le concept »** *— Après révision d'un chapitre, l'IA joue l'élève curieux et pose des questions* | **P1** | ☐ TODO |
| ☐ | **Questions de suivi adaptatives** *— L'IA pose des questions de plus en plus précises pour identifier les trous* | **P1** | ☐ TODO |
| ☐ | **Score d'explication** *— L'IA évalue la qualité de l'explication + identifie les lacunes résiduelles* | **P2** | ☐ TODO |
| ☐ | **Conversion lacunes → cartes SRS** *— Les points faibles détectés deviennent des cartes prioritaires dans le deck* | **P1** | ☐ TODO |

### 🎧 Import audio/vidéo + transcription

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Import fichiers audio/vidéo** *— MP3, M4A, MP4, MOV via drag-drop web — limite 2h gratuit / 4h Pro* | **P1** | ☐ TODO |
| ☐ | **Transcription Gemini multimodal** *— Audio → texte via Gemini 3 Flash, FR/EN/ES/DE* | **P0** | ☐ TODO |
| ☐ | **Correction de transcription** *— Termes à faible confiance surlignés, édition inline* | **P1** | ☐ TODO |
| ☐ | **Résumé structuré par chapitre** *— Résumé IA des concepts clés depuis le cours source, avant les cartes* | **P1** | ☐ TODO |
| ☐ | **Import YouTube** *— Coller un lien → récupérer la transcription → même workflow que PDF* | **P2** | ☐ TODO |

### 📄 Page Cours — espace de travail intelligent

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Viewer de cours** *— Rendu propre du PDF importé, sommaire auto-généré, navigation par chapitre* | **P0** | ☐ TODO |
| ☐ | **Barre d'outils contextuelle** *— Sélectionner un passage → créer une carte / expliquer / ajouter au résumé / surligner* | **P0** | ☐ TODO |
| ☐ | **Chat avec le cours** *— Questions en langage naturel, réponses ancrées dans le cours source avec citation cliquable* | **P0** | ☐ TODO |
| ☐ | **Multi-outputs depuis le cours** *— Flashcards · Résumé · Plan restructuré · Mind map · Fiche mémo · Audio overview · Examen blanc* | **P0** | ☐ TODO |
| ☐ | **Résumé progressif éditable** *— Construit manuellement ou par IA, réorganisable par drag & drop, exportable en PDF* | **P1** | ☐ TODO |
| ☐ | **Indicateur de couverture** *— % du cours déjà transformé en flashcards / intégré au résumé* | **P1** | ☐ TODO |

### 🔧 Technique V2

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ✅ | **Rate limiting IA** *— Rate limiting PostgreSQL (10 req/h par user) via `check_ai_rate_limit()` RPC* | **P0** | ✅ Done |
| ☐ | **Migration vers rate limiting Redis** *— Queue IA avec rate limiting Redis par utilisateur (scaling)* | **P1** | ☐ TODO |
| ☐ | **Import Anki (.apkg)** *— Parser + import des decks Anki existants avec scheduling FSRS préservé* | **P1** | ☐ TODO |
| ☐ | **Import Quizlet** *— Migration en 1 clic des sets Quizlet existants* | **P1** | ☐ TODO |
| ☐ | **Image occlusion avancée** *— Multi-zones, formes libres, zoom — dealbreaker pour PASS* | **P0** | ☐ TODO |
| ☐ | **LaTeX natif pour les maths** *— Rendu KaTeX dans les cartes (recto + verso)* | **P1** | ☐ TODO |

---

## V2.5 — Réseau + Viralité

> Effet réseau + profil de compétences · ETA : +2-3 mois après V2

*Créer l'effet réseau qui rend Mnemo viral dans les promos PASS. Plus il y a d'utilisateurs dans une promo, meilleur est le deck collectif, plus ça attire de nouveaux utilisateurs.*

### 🏆 Profil de compétences vérifiable

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Radar chart par matière** *— Taux de maîtrise mesuré par FSRS, visuel et partageable* | **P0** | ☐ TODO |
| ☐ | **Lien de partage public** *— URL unique pour montrer son profil (pas les données brutes)* | **P0** | ☐ TODO |
| ☐ | **Matching partenaires d'étude** *— « Qui dans ma promo maîtrise la cardio ? » — recherche par compétence* | **P1** | ☐ TODO |
| ☐ | **Badges de maîtrise** *— Badges débloqués à 80%, 90%, 95% de maîtrise par matière* | **P2** | ☐ TODO |

### 📊 Leaderboards opt-in

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Leaderboard promo hebdo** *— Classement par rétention mesurée (pas par temps passé), opt-in* | **P1** | ☐ TODO |
| ☐ | **Défis entre amis** *— « Qui maîtrise le plus de cartes d'anatomie cette semaine ? »* | **P2** | ☐ TODO |
| ☐ | **Study rooms avec timer partagé** *— Sessions de révision synchronisées avec des amis, en temps réel* | **P2** | ☐ TODO |

### 📈 Analytics avancées

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Prédiction de note à l'examen** *— Basée sur les examens blancs + rétention FSRS + historique* | **P2** | ☐ TODO |

### 🎙️ Audio learning

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Audio overview podcast** *— Résumé audio 5-10 min d'un chapitre (TTS Gemini ou ElevenLabs)* | **P1** | ☐ TODO |
| ☐ | **Écoute + questions de rappel** *— Toutes les 10 min : 2-3 questions retrieval practice intégrées dans l'audio* | **P1** | ☐ TODO |

### 🔬 Mnemo Scholar

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Intégration PubMed / arXiv / HAL** *— Enrichissement des cartes avec les dernières publications scientifiques pertinentes* | **P1** | ☐ TODO |
| ☐ | **Lien source scientifique sur chaque carte** *— Citation cliquable vers l'article d'origine* | **P1** | ☐ TODO |
| ☐ | **Alerte mise à jour scientifique** *— Si un article récent contredit une carte existante → notification email* | **P2** | ☐ TODO |

---

## V3.0 — B2B + Institutionnel

> Licences prépas, universités, centres de formation · ETA : +6 mois après V2.5

*Mnemo entre dans les institutions. Les prépas PASS paient pour un outil qui suit la progression de leurs étudiants. Les universités intègrent Mnemo à leur LMS. Le pricing passe à du B2B (licence par étudiant ou par établissement).*

### 🏫 Offre Classe / Promo

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Dashboard enseignant** *— Vue par étudiant : progression, taux de rétention, lacunes identifiées* | **P0** | ☐ TODO |
| ☐ | **Assignation de decks** *— L'enseignant crée un deck → le pousse à toute la classe* | **P0** | ☐ TODO |
| ☐ | **Contenus officiels intégrés** *— Partenariats avec éditeurs (fiches La Martingale, collèges des enseignants)* | **P1** | ☐ TODO |
| ☐ | **Rapports de progression** *— Export PDF/CSV des stats par étudiant pour les conseils pédagogiques* | **P1** | ☐ TODO |

### 🔗 Intégration LMS

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Intégration Moodle** *— Plugin LTI pour lancer Mnemo depuis Moodle* | **P1** | ☐ TODO |
| ☐ | **SSO institutionnel** *— SAML / CAS pour les universités françaises* | **P0** | ☐ TODO |
| ☐ | **API ouverte** *— REST API pour intégration avec les systèmes existants* | **P1** | ☐ TODO |

### 💰 Pricing B2B

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Tier Classe/Promo** *— 2,99 €/étudiant/mois (min. 10) — partage decks + dashboard enseignant* | **P0** | ☐ TODO |
| ☐ | **Tier Institutionnel** *— Sur devis — licence établissement, SLA, support prioritaire* | **P0** | ☐ TODO |
| ☐ | **Facturation centralisée** *— L'établissement paie pour tous ses étudiants* | **P1** | ☐ TODO |

### 🇫🇷 Contenu français PASS

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Deck pré-curé anatomie** *— 500+ cartes avec image occlusion, tagué par UE* | **P0** | ☐ TODO |
| ☐ | **Deck pré-curé biochimie** *— 500+ cartes cloze, tagué par chapitre* | **P0** | ☐ TODO |
| ☐ | **Deck pré-curé pharmacologie** *— 300+ cartes, classes médicamenteuses, mécanismes d'action* | **P1** | ☐ TODO |
| ☐ | **Templates par fac** *— Pré-config du barème QCM et de la distribution des UE par université* | **P1** | ☐ TODO |

---

## V4.0 — Plateforme / OS de l'étudiant

> L'infrastructure cognitive complète · Vision long terme

*Mnemo n'est plus une app — c'est le système d'apprentissage qui sait ce que chaque étudiant maîtrise, ce qu'il doit encore apprendre, à quel rythme il progresse, et quel plan lui permettra d'atteindre son objectif. Il s'intègre à tout, il suit l'étudiant sur toute sa scolarité.*

### 🤖 IA tuteur personnalisé

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Tuteur socratique complet** *— Mode conversation longue, grounded dans les sources, approche scaffolded* | **P0** | ☐ TODO |
| ☐ | **Simulateur ECOS** *— Cas cliniques interactifs format ECOS pour les D4-D6* | **P1** | ☐ TODO |
| ☐ | **Assistant LCA** *— Aide à la lecture critique d'article (statistiques, méthodologie)* | **P2** | ☐ TODO |

### 📚 Import universel

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Import depuis Notion** *— Sync bidirectionnelle des pages Notion → decks Mnemo* | **P1** | ☐ TODO |
| ☐ | **Import depuis Google Docs** *— OAuth + extraction de contenu* | **P1** | ☐ TODO |
| ☐ | **Import depuis Quizlet** *— Migration en 1 clic des sets existants* | **P1** | ☐ TODO |

### 🌍 Expansion

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **i18n complète** *— Interface en anglais, espagnol, allemand — au-delà du français* | **P0** | ☐ TODO |
| ☐ | **Segments concours** *— CAPES, Agrégation, ENS, Sciences Po, HEC — templates dédiés* | **P1** | ☐ TODO |
| ☐ | **Segment droit** *— CRFPA, barreau — articles de loi, jurisprudence, cas pratiques* | **P1** | ☐ TODO |
| ☐ | **Segment lycéens (bac)** *— 700 000+ candidats/an — à adresser après PMF validé* | **P2** | ☐ TODO |

### 📱 Profil de progression portable

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Graph de compétences persistant** *— Toutes les matières, toutes les années, un seul profil* | **P0** | ☐ TODO |
| ☐ | **Export de données complet** *— L'étudiant peut exporter toutes ses données à tout moment (.json, .apkg)* | **P0** | ☐ TODO |
| ☐ | **Marketplace de decks certifiés** *— Decks vérifiés par des enseignants, notation communautaire, revenue sharing* | **P1** | ☐ TODO |

---

## Annexe — Features web déjà implémentées (socle V1.0)

Validées par inspection du code source au 2026-04-17.

### Core FSRS & révision

- ✅ **Algorithme FSRS v6** *— Wrapper ts-fsrs dans [packages/shared/src/fsrs/](packages/shared/src/fsrs/)*
- ✅ **Boucle de révision 3 boutons** *— Pas su / Hésité / Su, transitions < 300ms*
- ✅ **Queue prioritaire FSRS** *— `sortCardsByPriority` (overdue → due → new, 1:5)*
- ✅ **Catch-up après absence** *— `selectCatchupCards`, cap à 30 cartes*

### Auth & comptes (web)

- ✅ **Supabase Auth email** *— Signup, login, callback OAuth*
- ✅ **Google SSO web** *— Supabase OAuth + redirection auth callback*
- ✅ **Apple SSO web** *— Supabase OAuth*
- ✅ **Protection routes** *— `apps/web/src/proxy.ts` (Next.js 16)*

### CRUD & données

- ✅ **CRUD decks & cards web** *— RSC pour fetch + Client Components + `router.refresh()`*
- ✅ **Types Supabase générés** *— [packages/shared/src/types/database.ts](packages/shared/src/types/database.ts)*
- ✅ **RLS policies** *— Un user ne voit que ses données*
- ✅ **Seed de dev** *— test@mnemo.dev / Test1234!*

### IA multi-provider

- ✅ **Architecture multi-provider** *— Gemini, OpenAI, Mistral*
- ✅ **BYOK (Bring Your Own Key)** *— Clés user chiffrées AES-256-GCM*
- ✅ **Edge Function `generate-cards`** *— Texte → flashcards JSON*
- ✅ **Edge Function `manage-api-keys`** *— CRUD clés user + test*
- ✅ **Badge « IA — à vérifier »** *— Validation individuelle + batch*
- ✅ **Fallback clé user → clé plateforme**
- ✅ **Rate limiting PostgreSQL** *— `check_ai_rate_limit()` RPC (10 req/h)*

### Gamification & stats (web)

- ✅ **Streak quotidien** *— Calcul via historique reviews, persisté*
- ✅ **XP basés sur stabilité FSRS** *— `calculateXP()`*
- ✅ **Dashboard web** *— Streak, objectif, maîtrise par deck*
- ✅ **Page profil web** *— Heatmap 12 semaines, bar chart 7j, rétention, maîtrise, sessions*
- ✅ **Streak freeze** *— `shouldFreezeStreak()` utility*
- ✅ **Mastery calculation** *— [packages/shared/src/utils/mastery.ts](packages/shared/src/utils/mastery.ts)*

### Types de cartes

- ✅ **Cartes basiques** *— Recto/verso*
- ✅ **Cartes cloze** *— `{{c1::...}}` syntax, util dans [cloze.ts](packages/shared/src/utils/cloze.ts)*
- ☐ **Image occlusion** *— V2.0*

### Qualité & infra

- ✅ **40 tests unitaires** *— Vitest (cloze, streak, scheduler, xp, mastery)*
- ✅ **Tests E2E Playwright** *— Auth redirect, smoke*
- ✅ **CI GitHub Actions** *— Typecheck, lint, test, Docker build, E2E*
- ✅ **PostHog analytics web** *— `posthog-js`*
- ✅ **Docker build production** *— Image standalone Next.js*
- ✅ **Turborepo monorepo** *— apps/web, packages/shared (apps/mobile gelé)*
