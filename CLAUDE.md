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

## Commandes
- npx expo start / npx expo start --clear
- npx tsc --noEmit / npx expo lint

Avant de terminer une tâche : lint + typecheck sans erreur.
