# apps/mobile — React Native (Expo)

## Setup

- Expo SDK 52+ avec expo-router pour le routing file-based
- NativeWind v4 pour le styling (Tailwind CSS sur React Native)
- Expo Haptics pour le feedback tactile sur les boutons de review

## Patterns

- Navigation : expo-router file-based dans `app/`. Chaque écran = un fichier
- Animations : react-native-reanimated pour les transitions de cartes (flip, slide)
- Stockage offline : MMKV pour la queue de reviews offline, pas AsyncStorage
- Gestures : react-native-gesture-handler pour le swipe sur les cartes

## Écrans principaux

- `app/(tabs)/index.tsx` : écran d'accueil (cartes dues, streak, bouton Réviser)
- `app/(tabs)/decks.tsx` : liste des decks
- `app/review/[deckId].tsx` : session de révision (1 carte = tout l'écran)
- `app/import/index.tsx` : import PDF / texte / audio
- `app/onboarding/` : flow d'onboarding (matière → démo → accueil)

## Règles spécifiques

- Tester sur iOS ET Android avant chaque PR
- Les composants partagés vivent dans `packages/shared`, pas ici
- Pas de `Platform.select` sauf pour les différences natives incontournables
- L'écran de review doit être en mode focus : pas de header, pas de tab bar, pas de status bar
- Toujours utiliser `SafeAreaView` pour le layout
