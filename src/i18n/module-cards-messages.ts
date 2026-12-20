/** Textes repris de fluid-web (messages/*.json : routines=routines.card, reading=reading.card, budget=budget.card, sport=sport.card, food=food.card, travel=travel.card, eveningsLeft=reading.eveningsLeft, percent=reading.progress, streakDays=routines.card.bestDays, modules=modules, home=homeModules). Format ICU. */
import { deviceLocale } from "./index";

export const MODULE_CARDS_MESSAGES = {
  fr: {
    routines: {
      label: "Routines",
      emptyTitle: "Ta première habitude",
      emptyDetail: "Crée-la, ou laisse-moi t'en proposer",
      restDay: "Jour de repos",
      allDone: "Tout est fait",
      todo: "{count, plural, one {# habitude à faire} other {# habitudes à faire}}",
      bestDays:
        "{name} : {count, plural, one {# jour} other {# jours}} de suite",
      bestWeeks:
        "{name} : {count, plural, one {# semaine} other {# semaines}} de suite",
    },
    reading: {
      label: "Lecture",
      reading: "En cours",
      recoFor: "Reco pour toi",
      emptyTitle: "Ton premier livre",
      emptyDetail: "Ajoute un livre ou découvre tes recos",
      books: "{count, plural, one {# livre} other {# livres}}",
    },
    budget: {
      label: "Budget",
      spentOf: "{spent} sur {envelope}",
      spent: "{spent} cette semaine",
      week: "Cette semaine",
      goal: "{name} : {percent} %",
    },
    sport: {
      label: "Sport",
      noPlan: "Ton programme",
      noPlanDetail: "Je te le prépare en quelques secondes",
      done: "Séance faite",
      rest: "Repos aujourd'hui",
      minutes: "{count} min",
    },
    food: {
      label: "Alimentation",
      nothing: "Rien de prévu ce soir",
      noPlan: "Ton planning de repas",
      toBuy:
        "{count, plural, one {# article à acheter} other {# articles à acheter}}",
      minutes: "{count} min",
    },
    travel: {
      label: "Voyage",
      none: "Ton prochain voyage",
      noneDetail:
        "{count, plural, =0 {Rêvons-le ensemble} one {# idée de voyage} other {# idées de voyage}}",
      ongoing: "En voyage",
      countdown:
        "{count, plural, =0 {Départ aujourd'hui} one {Départ demain} other {Départ dans # jours}}",
    },
    eveningsLeft:
      "{count, plural, =0 {C'est presque fini} one {Encore ~# soir} other {Encore ~# soirs}}",
    percent: "{percent} %",
    streakDays:
      "{name} : {count, plural, one {# jour} other {# jours}} de suite",
    modules: {
      title: "Tes modules",
      description:
        "Lecture, Alimentation, Voyage, Sport, Routines, Budget : active ceux qui te servent.",
      count: "{active} sur {total} actifs",
      active: "Actifs",
      discover: "À découvrir",
      addTitle: "Ajouter {name} ?",
      add: "Ajouter",
      later: "Pas maintenant",
      enable: "Activer {name}",
      enabled: "C'est ajouté",
      settings: "Réglages",
      soonBadge: "Bientôt",
      error: "Impossible d'activer ce module. Réessaie.",
      move: "Déplacer {name}",
      dragInstructions:
        "Pour déplacer un module, appuie sur Espace, utilise les flèches, puis Espace pour le poser ou Échap pour annuler.",
      dragStart: "{name} sélectionné.",
      dragOver: "{name} en position {position}.",
      dragEnd: "{name} posé en position {position}.",
      dragCancel: "Déplacement de {name} annulé.",
      edit: "Modifier",
      editDone: "OK",
      remove: "Retirer {name}",
      removeTitle: "Retirer {name} ?",
      removeHint:
        "Le module disparaît de ton accueil. Tes données sont gardées : tu le retrouves en le réactivant.",
      removeYes: "Retirer",
      removeNo: "Annuler",
      removeError: "Impossible de retirer ce module. Réessaie.",
    },
    home: {
      brief: "Ton brief du matin",
      briefSoon: "Chaque matin, Armoni te résumera ta journée ici.",
      progress: "Ta progression",
      progressSoon: "XP, niveaux et séries arrivent bientôt.",
      title: "Tes modules",
      manage: "Gérer",
      soon: "Bientôt",
      soonDetail: "Ce module arrive bientôt.",
      none: "Active des modules dans ton profil pour les voir ici.",
    },
  },
  en: {
    routines: {
      label: "Routines",
      emptyTitle: "Your first habit",
      emptyDetail: "Create it, or let me suggest some",
      restDay: "Rest day",
      allDone: "All done",
      todo: "{count, plural, one {# habit to do} other {# habits to do}}",
      bestDays: "{name}: {count, plural, one {# day} other {# days}} in a row",
      bestWeeks:
        "{name}: {count, plural, one {# week} other {# weeks}} in a row",
    },
    reading: {
      label: "Reading",
      reading: "Reading",
      recoFor: "Picked for you",
      emptyTitle: "Your first book",
      emptyDetail: "Add a book or see your picks",
      books: "{count, plural, one {# book} other {# books}}",
    },
    budget: {
      label: "Budget",
      spentOf: "{spent} of {envelope}",
      spent: "{spent} this week",
      week: "This week",
      goal: "{name}: {percent}%",
    },
    sport: {
      label: "Sport",
      noPlan: "Your program",
      noPlanDetail: "I'll build it in a few seconds",
      done: "Session done",
      rest: "Rest day",
      minutes: "{count} min",
    },
    food: {
      label: "Food",
      nothing: "Nothing planned tonight",
      noPlan: "Your meal plan",
      toBuy: "{count, plural, one {# item to buy} other {# items to buy}}",
      minutes: "{count} min",
    },
    travel: {
      label: "Travel",
      none: "Your next trip",
      noneDetail:
        "{count, plural, =0 {Let's dream it up} one {# trip idea} other {# trip ideas}}",
      ongoing: "Traveling",
      countdown:
        "{count, plural, =0 {Leaving today} one {Leaving tomorrow} other {Leaving in # days}}",
    },
    eveningsLeft:
      "{count, plural, =0 {Almost done} one {About # more evening} other {About # more evenings}}",
    percent: "{percent}%",
    streakDays: "{name}: {count, plural, one {# day} other {# days}} in a row",
    modules: {
      title: "Your modules",
      description:
        "Reading, Food, Travel, Sport, Routines, Budget: turn on the ones you need.",
      count: "{active} of {total} active",
      active: "Active",
      discover: "Discover",
      addTitle: "Add {name}?",
      add: "Add",
      later: "Not now",
      enable: "Turn on {name}",
      enabled: "Added",
      settings: "Settings",
      soonBadge: "Soon",
      error: "Couldn't turn on this module. Try again.",
      move: "Move {name}",
      dragInstructions:
        "To move a module, press Space, use the arrow keys, then Space to drop it or Escape to cancel.",
      dragStart: "Picked up {name}.",
      dragOver: "{name} moved to position {position}.",
      dragEnd: "{name} dropped at position {position}.",
      dragCancel: "Moving {name} cancelled.",
      edit: "Edit",
      editDone: "Done",
      remove: "Remove {name}",
      removeTitle: "Remove {name}?",
      removeHint:
        "The module leaves your home. Your data is kept: turn it back on to find it again.",
      removeYes: "Remove",
      removeNo: "Cancel",
      removeError: "Couldn't remove this module. Try again.",
    },
    home: {
      brief: "Your morning brief",
      briefSoon: "Every morning, Armoni will sum up your day here.",
      progress: "Your progress",
      progressSoon: "XP, levels and streaks are coming soon.",
      title: "Your modules",
      manage: "Manage",
      soon: "Soon",
      soonDetail: "This module is coming soon.",
      none: "Turn on modules in your profile to see them here.",
    },
  },
};

export type ModuleCardsMessages = (typeof MODULE_CARDS_MESSAGES)["fr"];

export function useModuleCardsT(): ModuleCardsMessages {
  return MODULE_CARDS_MESSAGES[deviceLocale] as ModuleCardsMessages;
}
