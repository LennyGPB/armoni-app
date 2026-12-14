# armoni-app (app mobile)

@AGENTS.md

## Préférences
- Réponds en français, concis, sans explications sauf si demandé.
- Modifications minimales et ciblées ; pas de refacto non demandé.
- Demande avant d'ajouter une dépendance (toujours via npx expo install). Jamais de travail direct sur main.

## Produit
Voir FLUID.md (vision, écrans, modules, D.A.). Version web de référence : ../fluid-web.

## Stack
Expo SDK 58 (expo-router, routes dans src/app), TypeScript, NativeWind v4 (className, styles dans src/global.css), backend séparé : ../armoni-api (NestJS). URL API : EXPO_PUBLIC_API_URL.

## Architecture
- `src/theme` : palette (hex, src/theme/palette.ts) + mêmes couleurs en variables CSS (src/global.css) ; `useTheme()` pour le JS.
- `src/ui` : composants D.A. (Entity, Button, TextField, Skeleton, Backdrop, Screen/Block, TabBar, icônes SVG).
- `src/lib/api.ts` : client HTTP (jeton d'accès en mémoire, refresh dans SecureStore, rafraîchissement unique sur 401, timeout).
- `src/lib/auth.tsx` : session, `useAuth()` ; React Query pour toutes les données serveur.
- `src/i18n` : textes FR/EN (`useT()`).
- Animations : Reanimated uniquement (`.get()` / `.set()`, règle du React Compiler).
- Chaque écran qui charge affiche un Skeleton, jamais un écran vide.

## Commandes
- npx expo start / npx expo start --clear
- npx tsc --noEmit / npx expo lint

Avant de terminer une tâche : lint + typecheck sans erreur.
