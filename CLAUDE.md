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
- `src/ui/splash.tsx` : ouverture de l'app, au-dessus de la navigation (`src/app/_layout.tsx`), au lancement et après une connexion. Suite exacte du splash natif (`splash-light.png` / `splash-dark.png` = le logo à l'instant 0, 160 points ; les refaire si `logo-shape.ts` change) ; les six modules tournent tant que `/me` charge, puis la bulle les avale et s'ouvre sur l'app.
- Entre deux blocs : du vide (`GAP`, `ui/gap.ts`), jamais d'attache dessinée. Les fils liquides sont réservés aux choix et aux listes.
- `src/lib/api.ts` : client HTTP (jeton d'accès en mémoire, refresh dans SecureStore, rafraîchissement unique sur 401, timeout).
- `src/lib/auth.tsx` : session, `useAuth()` ; React Query pour toutes les données serveur.
- `src/i18n` : textes FR/EN (`useT()`).
- `src/app/sign-in.tsx` + `src/auth` : connexion en deux temps. Accueil (`brain-scene.tsx` : l'entité reliée à ses six modules, qui lui envoient leur matière tour à tour ; créer un compte, se connecter, Apple et Google en deux gouttes reliées), puis email et mot de passe (`auth-field.tsx`), bouton posé sur le clavier.
- Google (`src/auth/google.ts`) : fenêtre native Android, jeton vérifié par `POST /auth/google`. `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (.env) = client « Web » ; le client « Android » (package + SHA-1 de la clé de signature) est dans la console Google : en ajouter un pour la clé du Play Store. iOS : client iOS + plugin `iosUrlScheme` à faire.
- `src/onboarding` : modèle (étapes, modules, questions ; miroir de ../armoni-api/src/modules/registry.ts), écrans et champs. Textes : src/i18n/onboarding-messages.ts (repris de fluid-web).
- `src/onboarding/welcome.tsx` : accueil de l'onboarding (promesse en deux temps + démo : une phrase devient une goutte, l'entité l'avale et montre le module). Textes propres : src/i18n/welcome-messages.ts.
- `src/onboarding/tone-field.tsx` : choix du ton (aussi dans le Profil) : l'entité redit son message dans le ton touché, avec son allure ; fil liquide du ton choisi à la bulle.
- `src/onboarding/generating.tsx` → `reveal.tsx` : l'entité avale les réponses de l'utilisateur pendant l'appel IA (`absorb-pill.tsx`, partagé avec l'accueil), puis rend le titre, les mots clés (`**…**` du portrait) et le portrait.
- `src/dump` : le dump (types, champs modifiables par outil, cartes, feuille de correction, offres de module) ; écran `(app)/dump.tsx`. Aucune copie des schémas : une action corrigée est revalidée par `POST /dump/check`. Textes : src/i18n/dump-messages.ts (ICU, formaté par src/lib/icu.ts).
- `src/home` : accueil (requêtes `/home` et `/home/brief`, mises à jour optimistes, carte du brief, programme du jour) ; écrans `(app)/(tabs)/index.tsx` et `(app)/checkin.tsx` (check-in du soir, une question par écran ; dépenses + texte libre → `/dump?text=&checkin=`, rangé tout de suite puis relié au check-in). Textes : src/i18n/home-messages.ts (repris de fluid-web).
- Actions serveur : `rpc()` / `rpcOk()` (src/lib/rpc.ts) → `POST /rpc/:ns/:action` ; lectures : `GET /views/...` avec React Query. Après une écriture, invalider la clé du module + `["home"]` + `["cards"]`.
- `src/modules/<module>` (routines, reading, budget, sport, food, travel) : modèle (types, requêtes) + feuilles/composants ; écrans dans `(app)/<module>/`. src/modules/cards.tsx : `ModuleCards` (onglet Modules, en grand) et `ModuleSlider` (accueil, petites tuiles à faire glisser).
- Fiche d'une habitude (`(app)/routines/[habitId].tsx`) : volontairement courte (nom, 7 derniers jours à toucher via `useCheckDay`, « C'est fait »). Pied « fait / annuler » commun au sport : `ui/done-bar.tsx`. Accueil : un `HomeBlock` `complete` se remplit de la couleur de son module et s'estompe. Textes propres : src/i18n/routines-own-messages.ts.
- Sport : `(app)/sport/edit.tsx` crée ou modifie une séance (`custom` : l'IA la garde en refaisant le programme ; `exercise-sheet.tsx` pour un exercice) ; `(app)/sport/session.tsx?id=` montre le programme d'une séance (`exercise-list.tsx`). On ne suit pas une séance dans l'app (comme la lecture) : on la coche comme faite (`session-done.tsx`, accueil), `setSessionDoneAction` l'enregistre telle que prévue. Textes propres : src/i18n/sport-session-messages.ts.
- Voyage : `(app)/travel/edit.tsx` ajoute son propre voyage ou en modifie un (`?id=` ; dates : `ui/range-calendar.tsx`, deux gouttes reliées) ; `(app)/travel/new.tsx` = propositions de l'IA, une par carte (`idea-slider.tsx`, l'avion suit le glissement). Textes propres : src/i18n/travel-own-messages.ts.
- Alimentation : `(app)/food/index.tsx` = semaine qui se touche + un repas par carte (`meal-slider.tsx`, sur `ui/card-slider.tsx`) ; `(app)/food/recipe/[mealId]` = fiche (quantités selon les personnes) ; `(app)/food/cook/[mealId]` = mode cuisine pas à pas, avec minuteur ; `RecipeSheet` (`recipe-parts.tsx`) pour une recette hors planning (favorite, idée). Rayons : `aisle-icons.tsx`. Textes propres : src/i18n/food-own-messages.ts.
- Lecture : `(app)/reading/index.tsx` (livre en cours ou à commencer, semaine, recos, étagères). Bouton du bas : « Commencer à lire » (passe « En cours »), puis « Noter ma lecture » (`PageSheet`, `page-picker.tsx` : avancer = `logReadingAction`, la lecture du jour compte pour l'XP et les quêtes ; reculer = une correction). Pas de mode lecture : on ne lit pas dans l'app. `note-sheet.tsx`. Textes propres : src/i18n/reading-own-messages.ts.
- Budget : `(app)/budget/index.tsx` = mois en 3 onglets (abonnements, achats prévus + dernières dépenses, revenus) + solde prévu / disponible (`useBudgetPlan`, `/views/budget/plan`) ; `(app)/budget/more.tsx` = ancien écran (enveloppes, épargne, répartition). Textes propres : src/i18n/budget-plan-messages.ts.
- Mental, Sommeil, Animaux, Couple (propres à l'app, absents du web) : `src/modules/{mental,sleep,pets,couple}`, écrans du même nom. Écritures par `useLifeMutation` (`src/modules/life.ts`, optimiste). Bien-être, jamais médical. Rien d'intime dans une notification (humeur, nuit, prénom, animal).
- Textes de ces modules : `src/i18n/{mental,sleep,pets,couple}-messages.ts` ; ceux qu'ils ajoutent ailleurs (dump, cartes, badges, onboarding) sont dans `life-messages.ts`, fusionnés par `extend()`.
- `src/review` + `(app)/review.tsx` : revue de la semaine (une étape par écran) ; carte d'accueil quand `home.reviewWeek`.
- `src/brain` : Mon cerveau (onglet : question, recherche instantanée, propositions, conversations ; `(app)/brain/[conversationId]` : le chat, « new » + `?q=` pour une nouvelle question ; une action proposée ouvre `/dump?text=`). `(app)/dumps.tsx` : historique.
- `src/progress` + `(tabs)/progress.tsx` : progression (`GET /views/progress`, détail d'une quête). `src/progress/liquid.tsx` : `LevelDrop` (niveau qui se remplit d'XP), `Beads` (une perle par pas d'une quête), `BadgeDrop` ; une quête et un badge portent la couleur de leur module (`QUEST_LOOK`, `badgeTone`). `src/progress/xp-feedback.tsx` (monté dans `(app)/_layout.tsx`) : toast « +N XP » et passage de niveau après chaque mutation.
- `src/profile` + `(app)/profile.tsx` : une seule page, sans onglets : `constellation.tsx` (toi au centre, cinq gouttes à toucher), modules, puis une ligne par réglage qui ouvre sa feuille (`SheetBlock`). profil et réglages (`GET /views/profile`) ; `(app)/profile-module/[module]` : réglages d'un module. Langue : `PATCH /me`, `setLocale()`, puis `POST /me/translate` en arrière-plan (textes déjà enregistrés) (src/i18n : `deviceLocale` est une liaison vivante ; la racine remonte la navigation via `useLocale()`). Ne pas figer `deviceLocale` dans une constante de module.
- `src/notifications` : notifications programmées sur le téléphone, sans serveur (`GET /views/reminders` = 7 prochains jours). `plan.ts` (règles pures : deux créneaux par jour au plus, la journée et le soir ; voyage, séance, semaine et série prennent la place d'un créneau, jamais en plus ; rien la nuit ; on espace sans ouverture), `schedule.ts` (autorisation, programmation), `reminders.tsx` (monté dans `(app)/_layout.tsx` : tout est reprogrammé à l'ouverture et après chaque mutation), `block.tsx` (Profil), `ask.tsx` (dernier écran de l'onboarding). Interrupteurs gardés sur l'appareil. Écran verrouillé : jamais de montant, de titre de tâche ni de nom d'habitude. Textes : src/i18n/notifications-messages.ts. Toucher une notification : à essayer dans la version de développement (Expo Go Android plante).
- `src/voice` : dictée par la reconnaissance du téléphone (`expo-speech-recognition`). Le bouton central ouvre `/dump?voice=1` et écoute tout de suite ; les mots s'écrivent en direct (`use-dictation.ts`), écrire au clavier coupe le micro. Module natif absent d'Expo Go : `voiceAvailable` est faux et le clavier s'ouvre. Textes : src/i18n/voice-messages.ts.
- Compte : `useAuth().deleteAccount()` (`DELETE /me`, cascade) ; déconnexion et suppression annulent les notifications.
- Thème : mode (système/clair/sombre) et accent gardés sur l'appareil (`src/lib/prefs.ts`) ; toutes les couleurs posées en variables CSS sur la vue racine (`vars()`). Sur le web, le schéma système est lu via matchMedia après l'hydratation.
- Pages d'un module : `ModuleTheme` (src/theme/theme.tsx), posé par `(app)/_layout.tsx` selon le dossier de la route, remplace l'accent par la couleur du module. Dans ces pages, utiliser simplement `accent`. Nouveau module : l'ajouter à `TONES`.
- Opacités : tailwind.config.js ajoute 6, 8, 12 (`bg-fg/8`, `border-fg/12`) absentes de l'échelle par défaut.
- Bouton principal d'un écran : `ui/liquid-button.tsx` (pilule de liquide, flèche dans une goutte ; un seul par écran, `quiet` pour « Passer ») ; les autres actions : `ui/button.tsx`. Il va dans `footer` de `Page` (toujours en bas, même sur un écran vide) ; une seconde action : `Button secondary` juste au-dessus, dans le même pied. Marge sous un bouton collé en bas : `bottomSpace(insets.bottom)` (`ui/bottom-space.ts`). Pas de fondu opaque derrière : il couvre le dégradé du fond.
- Forme d'une question selon son type : quantité ordonnée → `ui/liquid-gauge.tsx` (à gauche = pas de réponse) ; 2 ou 3 réponses illustrées → `ui/big-choice.tsx` ; longue liste → `ChipGroup` (icônes : `src/onboarding/choice-icons.tsx`). Prop `color` = couleur du module. Aiguillage : `src/onboarding/module-questions.tsx` (`SCALES`, `BIG`).
- Listes : à cocher → `ui/check-chain.tsx` (gouttes reliées quand cochées, les non cochées toujours en haut ; la seule case de l'app, `ui/drop-check.tsx`) ; à lire ou à ouvrir (étapes, jours, historique) → `ui/thread-list.tsx` (gouttes sur un fil, pas de filets) ; une semaine → `ui/week-thread.tsx` (`onPress` : elle devient une navigation, ex. programme de sport). Accueil : `src/home/day-thread.tsx`. Portrait : `src/onboarding/reveal-parts.tsx` (`LinkedBadges`, aussi au Profil).
- Écran vide ou attente de l'IA : `ui/hero.tsx` (grande bulle du module, titre, action), sans cadre.
- Logo : `ui/logo.tsx` (`Logo`, vivant ; `still` pour les petits logos répétés), forme dans `ui/logo-shape.ts` (au temps 0 = le logo de référence). Toujours vert, quel que soit l'accent. Il sert à l'ouverture, dans l'en-tête, au bouton vocal, à la connexion et partout où `Entity` n'a pas d'enfant. Images (icône, splash, notification) : `node scripts/logo-assets.mjs <dossier>`, puis conversion en PNG. Sous 90 points, deux dessins fixes qu'on ne fait que transformer : ne pas y redessiner le contour à chaque image (2 fois plus de calcul sur l'accueil).
- Un blob n'est jamais vide : `BubbleIcon` avec l'icône et la couleur du module ; `Entity` sans enfant est le logo.
- Clavier : `KeyboardAvoidingView behavior="padding"` aussi sur Android (dans une vraie build, la fenêtre ne rétrécit pas).
- Écran en feuille du bas (dump, check-in) : `ui/sheet-screen.tsx` en `transparentModal`. Pas de `formSheet` : sur Android, elle monte de toute la hauteur du clavier.
- Choix : `ChipGroup` (fils liquides au choix ; `linked` pour des onglets). Pas de couleurs calculées (`mix`) dans un style animé : les calculer avant.
- Briques communes : `ui/page.tsx` (écran empilé avec retour et pied flottant), `ui/tone-block.tsx`.
- Aussi : `ui/face.tsx` + `face-row.tsx` (visages d'humeur), `ui/date-input.tsx` (date tapée), `ui/time-stepper.tsx`, `ui/range-calendar.tsx` (`single` : un seul jour), `ui/load-error.tsx` (chargement raté : toujours lui, avec « Réessayer »).
- Réordonner une liste : `ui/sortable.tsx` (`SortableList` : maintenir puis glisser, l'écran défile près des bords grâce au `ScrollContext` de `Screen`). Utilisée par l'onglet Modules ; l'ordre choisi vaut aussi pour l'accueil, ne pas le retrier.
- `Page` et `Screen` : voile sous l'heure au défilement, et `ui/bottom-cover.tsx` cache le contenu sous le bouton du bas ou la barre d'onglets. La roue de rafraîchissement ne tourne que si on a tiré (`ui/pull.tsx`).
- Récompenses : `ui/droplets.tsx` (éclaboussure, une fois) à la coche, au dump rangé, à la journée bouclée, au niveau gagné ; vibration qui monte quand on coche en série (`check-chain.tsx`) ; pastille d'XP dans `progress/xp-feedback.tsx`. Rester bref, ne jamais bloquer un geste.
- Vocabulaire affiché : jamais « dump », mais « note » ou « ce que tu m'as dit ».
- Textes repris de fluid-web : `src/i18n/<nom>-messages.ts`, générés par un script à partir de ../fluid-web/messages (ne pas modifier à la main).
- Navigation : `(app)/_layout.tsx` garde l'onboarding tant que `me.onboarded` est faux. Tout nouvel écran de `(app)` doit être ajouté à `GUARDED` (sinon accessible, voire ouvert, pendant l'onboarding).
- `BlurView`, `LinearGradient`, `Svg` n'acceptent pas `className` : style direct. Un `<Svg>` en calque doit avoir width/height explicites.
- Animations : Reanimated uniquement (`.get()` / `.set()`, règle du React Compiler).
- Animation sans fin : jamais `withRepeat(-1)`, mais l'horloge de l'écran (`useClock()` + `swing`/`lap`, `src/ui/motion.tsx`). Elle s'arrête quand l'écran n'est plus devant ; `StageClock` est posé par les `_layout.tsx` (`screenLayout`).
- Ce qui bouge en continu : `MotionView` avec `style={[fixe, animé]}`, et dans le style animé seulement `transform`, `opacity`, rayons et couleurs. Une seule valeur de mise en page (width, height, position, overflow…), même constante, force un recalcul de la page à chaque image. C'est l'option `ANDROID_SYNCHRONOUSLY_UPDATE_UI_PROPS` (package.json, `reanimated` ; la changer demande une nouvelle build).
- `Animated.View` (branchée sur NativeWind) : style animé seul, jamais avec `className` ni dans un tableau (Android perd classes et style fixe) ; sinon `MotionView`. `entering`/`layout` + `className` : sans souci.
- Petites bulles répétées : `still` sur `Entity` (simples vues). Icône en relief : prop `shadow` de l'icône, pas deux icônes superposées. Pas de SVG plus grand que ce qui se voit.
- Chaque écran qui charge affiche un Skeleton, jamais un écran vide.

## Commandes
- npx expo start / npx expo start --clear
- bash scripts/build-android.sh (Git Bash) : version de développement Android, APK dans `C:\armoni-build`. À refaire seulement après un module natif ou un changement de plugin dans app.json ; ensuite `npx expo start` suffit. `npx expo run:android` échoue ici (chemins Windows de plus de 260 caractères).
- bash scripts/build-android.sh debugOptimized : même version de développement, code natif optimisé (plus fluide, à préférer). `release` : sans Metro, pour juger la vraie fluidité. Chaque build efface l'APK de l'autre variante.
- npx tsc --noEmit / npx expo lint

Avant de terminer une tâche : lint + typecheck sans erreur.
