import { deviceLocale } from "./index";

/** Textes d'Alimentation écrits pour l'app (pas repris de fluid-web). */
const FOOD_OWN_MESSAGES = {
  fr: {
    noMeal: "{day} : rien de prévu",
    today: "Aujourd'hui",
    protein: "Protéiné",
    restore: "Remettre au menu",
    change: "Modifier avec l'IA",
    changeHint: "« Plus de poisson », « rien de long mardi »…",
    changeIdeas: [
      "Plus rapide",
      "Plus de poisson",
      "Sans viande",
      "Moins cher",
    ],
    redo: "Tout refaire",
    favorites:
      "{count, plural, =0 {Aucune} one {# recette} other {# recettes}}",
    less: "Une personne de moins",
    more: "Une personne de plus",
    placeRow: "Jour et statut",
    otherHint: "Dis-moi ton envie, je change la recette",
    open: "Voir « {name} »",
    cookStart: "Cuisiner",
    next: "Étape suivante",
    timer: "Minuteur {count} min",
    timerStop: "Arrêter le minuteur",
    timerDone: "C'est l'heure !",
    bought: "{done} sur {total} dans le panier",
    haveLegend: "= je l'ai déjà",
    haveOne: "J'ai déjà : {name}",
    shoppingHint:
      "Ajoute ce qu'il te faut, ou laisse ton planning remplir la liste.",
    favoritesEmpty: "Tes recettes préférées",
    favoritesHint: "Touche le cœur d'une recette pour la garder ici.",
    error: "Ça n'a pas marché. Réessaie.",
    ideas: "Ce soir",
  },
  en: {
    noMeal: "{day}: nothing planned",
    today: "Today",
    protein: "High protein",
    restore: "Put back on the menu",
    change: "Change with AI",
    changeHint: "“More fish”, “nothing long on Tuesday”…",
    changeIdeas: ["Quicker", "More fish", "No meat", "Cheaper"],
    redo: "Redo everything",
    favorites: "{count, plural, =0 {None} one {# recipe} other {# recipes}}",
    less: "One person less",
    more: "One person more",
    placeRow: "Day and status",
    otherHint: "Tell me what you'd like, I'll change the recipe",
    open: "See “{name}”",
    cookStart: "Start cooking",
    next: "Next step",
    timer: "{count} min timer",
    timerStop: "Stop the timer",
    timerDone: "Time's up!",
    bought: "{done} of {total} in the basket",
    haveLegend: "= I already have it",
    haveOne: "I already have: {name}",
    shoppingHint: "Add what you need, or let your plan fill the list.",
    favoritesEmpty: "Your favorite recipes",
    favoritesHint: "Tap the heart on a recipe to keep it here.",
    error: "That didn't work. Try again.",
    ideas: "Tonight",
  },
};

export function useFoodOwnT() {
  return FOOD_OWN_MESSAGES[deviceLocale];
}
