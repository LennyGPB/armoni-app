import { deviceLocale } from "./index";

/** Textes de la fiche d'une habitude (écrits pour l'app, pas repris de fluid-web). */
const ROUTINES_OWN_MESSAGES = {
  fr: {
    did: "C'est fait",
    done: "Fait aujourd'hui",
    undo: "Annuler",
    week: "7 derniers jours",
    fix: "Un oubli ? Touche le jour.",
    record: "Record {count}",
    confirm: "Sûr ? Touche encore",
    error: "Ça n'a pas marché. Réessaie.",
    day: {
      done: "fait",
      joker: "joker",
      missed: "raté",
      off: "rien de prévu",
      pending: "à faire",
    },
  },
  en: {
    did: "Done",
    done: "Done today",
    undo: "Undo",
    week: "Last 7 days",
    fix: "Forgot one? Tap the day.",
    record: "Best {count}",
    confirm: "Sure? Tap again",
    error: "That didn't work. Try again.",
    day: {
      done: "done",
      joker: "joker",
      missed: "missed",
      off: "nothing planned",
      pending: "to do",
    },
  },
};

export type RoutinesOwnMessages = (typeof ROUTINES_OWN_MESSAGES)["fr"];

export function useRoutinesOwnT(): RoutinesOwnMessages {
  return ROUTINES_OWN_MESSAGES[deviceLocale];
}
