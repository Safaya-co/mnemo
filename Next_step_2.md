# Mnemo — Roadmap complète V1.0 → V4.0

**De la beta flashcards à l'OS de l'étudiant**

6 versions · 110+ tâches fonctionnelles · Priorisé P0/P1/P2

> Les tests utilisateurs, beta fermée, recrutement testeurs et sessions d'observation sont dans un document séparé (à venir).

*Confidentiel — usage interne · Avril 2026*

---

## V1.0 — MVP Launch

> App fonctionnelle end-to-end · ETA : S20

*Le core loop est jouable : un étudiant uploade un PDF, obtient des cartes, révise avec FSRS v6, voit sa progression, et revient après une pause sans être puni.*

### 🏗️ Finaliser le MVP

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Premier build EAS mobile** *— TestFlight (iOS) + Play Internal (Android)* | **P0** | ☐ TODO |
| ☐ | **Tests E2E Maestro** *— Mobile : onboarding, création deck, session review, fin de session* | **P1** | ☐ TODO |
| ☐ | **Landing page publique** *— Next.js — SEO, waitlist email, screenshots, CTA* | **P0** | ☐ TODO |
| ☐ | **Fiche App Store + Play Store** *— Screenshots, description, catégorie Éducation* | **P0** | ☐ TODO |
| 🔄 | **Bug fixes + polish final** *— Edge cases, crash reports, performance audit* | **P0** | 🔄 WIP |

### 📱 Onboarding (< 60 secondes)

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ✅ | **Flow onboarding mobile** *— Choix matière → objectif quotidien → date d'examen → dashboard* | **P0** | ✅ Done |
| ☐ | **Flow onboarding web** *— Même flux adapté responsive* | **P1** | ☐ TODO |
| ☐ | **Deck démo par matière** *— Médecine (anatomie), Droit, Langues, Sciences — 5 cartes chacun* | **P0** | ☐ TODO |
| ☐ | **Session test sans compte** *— Pattern Duolingo : valeur avant inscription (US-003)* | **P1** | ☐ TODO |

### 💳 Paiement + Freemium

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Intégration Stripe / RevenueCat** *— Abonnement Pro 4,99 €/mois, gestion iOS + Android + web* | **P0** | ☐ TODO |
| ☐ | **Gate freemium IA** *— 3 decks IA/mois en gratuit, compteur + message upgrade* | **P0** | ☐ TODO |
| ☐ | **Écran comparaison Gratuit vs Pro** *— 2 colonnes, bénéfices clairs, bouton « Non merci » visible* | **P0** | ☐ TODO |
| ☐ | **Gestion abonnement** *— Statut, prochaine facturation, annulation en 2 taps* | **P1** | ☐ TODO |

### 🔔 Notifications + Anti-abandon

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Notifications push mobile** *— Rappel quotidien configurable (défaut 19h), message bienveillant* | **P0** | ☐ TODO |
| ✅ | Écran de retour après absence *— Message chaleureux + session courte 10 min proposée (US-070)* | **P0** | ✅ Done |
| ✅ | Réintroduction progressive *— J1→J5 augmentation graduelle avant retour au flux normal* | **P0** | ✅ Done |
| ☐ | **Limite notifications** *— Après 7j sans session : 1 notif max puis silence* | **P1** | ☐ TODO |

### 🩺 Templates PASS

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Templates anatomie pré-configurés** *— Deck démo anatomie avec image occlusion basique* | **P1** | ☐ TODO |
| ☐ | **Templates biochimie** *— Deck démo cloze sur les voies métaboliques principales* | **P1** | ☐ TODO |

---

## V1.5 — Quick wins post-PMF

> Différenciateurs UX à faible coût de dev · ETA : +4-6 semaines après V1

*Features qui transforment chaque échec de mémorisation en moment d'apprentissage. Peu coûteuses en dev, impact UX disproportionné.*

### 🧠 Tuteur contextuel « Explique-moi »

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Bouton « Pourquoi ? » après un Pas su** *— Explication IA de 3-5 lignes grounded dans le cours source* | **P0** | ☐ TODO |
| ☐ | **Ancrage source** *— Lien vers le passage exact du PDF dont la carte est issue* | **P0** | ☐ TODO |
| ☐ | **Hypercorrection boost** *— Si l'étudiant était confiant mais s'est trompé → explication renforcée + carte marquée prioritaire* | **P1** | ☐ TODO |

### ⚡ Détection de fatigue cognitive

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Tracking temps de réponse** *— Mesure le temps entre affichage réponse et tap sur bouton* | **P0** | ☐ TODO |
| ☐ | **Détection de réponses réflexes** *— Si temps < 1s pendant 5+ cartes → alerte douce* | **P0** | ☐ TODO |
| ☐ | **Suggestion d'arrêt bienveillante** *— « Ta concentration baisse — reprends demain matin ? »* | **P0** | ☐ TODO |
| ☐ | **Tracking taux Su anormalement élevé** *— Si > 95% Su sur 20+ cartes → suggestion de passer en mode quiz* | **P1** | ☐ TODO |

### 📊 Améliorations dashboard

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Objectif quotidien configurable** *— Slider 10/20/30/50 cartes, jauge sur l'écran d'accueil* | **P0** | ☐ TODO |
| ☐ | **Sessions configurables** *— 5 / 15 / 25 min avec estimation du nombre de cartes* | **P1** | ☐ TODO |
| ☐ | **Résumé post-session enrichi** *— Cartes, % correct, XP, prochaine session recommandée* | **P1** | ☐ TODO |

### 🔐 Auth complète

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ✅ | **Google SSO** *— Web + Mobile (Supabase OAuth + expo-web-browser)* | **P0** | ✅ Done |
| ✅ | **Apple SSO** *— Web + Mobile iOS* | **P0** | ✅ Done |
| ✅ | **Page profil mobile** *— Streak, reviews, rétention %, maîtrise, sessions récentes, logout* | **P1** | ✅ Done |

---

## V2.0 — Learning App

> Au-delà des flashcards · Examens blancs + Coach + Promo · ETA : +3-4 mois après V1

*Mnemo passe de « app de flashcards avec de l'IA » à « plateforme d'apprentissage complète ». Les examens blancs calibrés par fac, le coach adaptatif, et les decks de promo sont les 3 features qui créent un moat réel.*

### 📝 Examens blancs IA calibrés par fac

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Sélection de la fac** *— L'étudiant choisit sa fac (Paris Cité, Sorbonne, Lyon, etc.) — stocké dans le profil* | **P0** | ☐ TODO |
| ☐ | **Génération QCM IA** *— QCM à 5 items (A-E) générés par Gemini depuis les decks de l'étudiant* | **P0** | ☐ TODO |
| ☐ | **Calibrage MCC par fac** *— Barème de notation spécifique (tout ou rien, points partiels, pénalités)* | **P0** | ☐ TODO |
| ☐ | **Mode examen chronométré** *— Timer 1-1.5 min/QCM, pas de retour en arrière, conditions réelles* | **P0** | ☐ TODO |
| ☐ | **Analyse post-examen par UE** *— Score par matière + identification des lacunes + ajustement automatique du planning SRS* | **P0** | ☐ TODO |
| ☐ | **Historique d'examens blancs** *— Progression visible sur plusieurs examens blancs* | **P1** | ☐ TODO |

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
| ☐ | **Partage de deck avec la promo** *— 1 tap pour partager un deck généré avec son groupe* | **P0** | ☐ TODO |
| ☐ | **Votes qualité par carte** *— Chaque utilisateur peut voter utile / pas utile / erreur sur chaque carte* | **P0** | ☐ TODO |
| ☐ | **Auto-amélioration des decks** *— Cartes avec taux d'échec anormal → flaggées et reformulées par l'IA* | **P1** | ☐ TODO |
| ☐ | **Deck « best of promo »** *— Les cartes les mieux notées remontent — curation algorithmique* | **P1** | ☐ TODO |
| ☐ | **Feed d'activité du groupe** *— Qui a révisé quoi, streak du groupe, nouveaux decks partagés* | **P2** | ☐ TODO |

### 🎓 Cours inversé — « Enseigne à l'IA »

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Mode « Explique-moi le concept »** *— Après révision d'un chapitre, l'IA joue l'élève curieux* | **P1** | ☐ TODO |
| ☐ | **Questions de suivi adaptatives** *— L'IA pose des questions de plus en plus précises pour identifier les trous* | **P1** | ☐ TODO |
| ☐ | **Score d'explication** *— L'IA score la qualité de l'explication + identifie les lacunes* | **P2** | ☐ TODO |
| ☐ | **Conversion lacunes → cartes SRS** *— Les points faibles détectés deviennent des cartes prioritaires* | **P1** | ☐ TODO |

### 🎧 Import audio/vidéo + résumés

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Enregistrement cours en amphi** *— Bouton record, arrière-plan, upload auto sur R2* | **P1** | ☐ TODO |
| ☐ | **Import fichiers audio/vidéo** *— MP3, M4A, MP4, MOV — limite 2h gratuit / 4h Pro* | **P1** | ☐ TODO |
| ☐ | **Transcription Gemini multimodal** *— Audio → texte via Gemini 3 Flash, FR/EN/ES/DE* | **P0** | ☐ TODO |
| ☐ | **Correction de transcription** *— Termes à faible confiance surlignés, édition inline* | **P1** | ☐ TODO |
| ☐ | **Résumé structuré par chapitre** *— Avant les cartes : résumé IA des concepts clés depuis le cours source* | **P1** | ☐ TODO |
| ☐ | **Import YouTube** *— Coller un lien → récupérer la transcription → même workflow* | **P2** | ☐ TODO |

### 🔧 Technique V2

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ✅ | **Rate limiting IA** *— Rate limiting PostgreSQL (10 req/h par user) via `check_ai_rate_limit()` RPC* | **P0** | ✅ Done |
| ☐ | **Import Anki (.apkg)** *— Parser + import des decks Anki existants avec scheduling* | **P1** | ☐ TODO |
| ☐ | **Image occlusion avancée** *— Multi-zones, formes libres, zoom — dealbreaker pour PASS* | **P0** | ☐ TODO |
| ☐ | **LaTeX natif pour les maths** *— Rendu KaTeX dans les cartes (recto + verso)* | **P1** | ☐ TODO |
| ☐ | **Sync offline robuste** *— MMKV queue + conflict resolution + indicateur de sync* | **P0** | ☐ TODO |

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
| ☐ | **Study rooms avec timer partagé** *— Sessions de révision synchronisées avec des amis* | **P2** | ☐ TODO |

### 📈 Analytics avancées

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Mode annales commentées** *— Upload annales PDF → IA identifie thèmes récurrents → cartes ciblées* | **P1** | ☐ TODO |
| ☐ | **Prédiction de note à l'examen** *— Basée sur les examens blancs + rétention FSRS + historique* | **P2** | ☐ TODO |
| ☐ | **Rétention cible ajustable** *— 80-95%, avec suggestion 85% pour sprints intensifs (Wilson 2019)* | **P1** | ☐ TODO |

### 🎙️ Audio learning

| | Tâche | Priorité | Statut |
|---|---|---|---|
| ☐ | **Audio overview podcast** *— Résumé audio 5-10 min d'un chapitre (TTS Gemini ou ElevenLabs)* | **P1** | ☐ TODO |
| ☐ | **Écoute + questions de rappel** *— Toutes les 10 min : 2-3 questions retrieval practice intégrées* | **P1** | ☐ TODO |
| ☐ | **Mode « révise en marchant »** *— Audio dans les transports → flashcards quand tu t'assieds* | **P2** | ☐ TODO |

---

## V3.0 — B2B + Institutionnel

> Licences prépas, universités, centres de formation · ETA : +6 mois après V2.5

*Mnemo entre dans les institutions. Les prépas PASS paient pour un outil qui suit la progression de leurs étudiants. Les universités intègrent Mnemo à leur LMS.*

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

*Mnemo n'est plus une app — c'est le système d'apprentissage qui sait ce que chaque étudiant maîtrise, ce qu'il doit encore apprendre, à quel rythme il progresse, et quel plan lui permettra d'atteindre son objectif.*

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