import { deviceLocale } from "./index";

/** Textes des notifications et de la suppression de compte, écrits pour l'app. */
const NOTIFICATIONS_MESSAGES = {
  fr: {
    channel: "Ta journée",
    morning: "Ta journée",
    free: "Rien de prévu, la journée est à toi.",
    care: "Un rendez-vous santé à ne pas oublier.",
    coupleDate: {
      today: "Une date importante aujourd'hui.",
      soon: "Une date importante dans 3 jours.",
    },
    at: {
      MORNING: "{title} ce matin",
      AFTERNOON: "{title} cet après-midi",
      EVENING: "{title} ce soir",
    },
    habits: "{count, plural, one {# habitude} other {# habitudes}}",
    habitsOnly:
      "{count, plural, one {# habitude t'attend.} other {# habitudes t'attendent.}}",
    tasks: "{count, plural, one {# chose à faire} other {# choses à faire}}",
    workout: "{title}, {minutes} min",
    workoutNow: "C'est le bon moment.",
    evening: "Comment s'est passée ta journée ?",
    eveningBody: "Raconte-la en deux minutes.",
    streak: "Ta série t'attend",
    streakBody: "Une petite action et ta série continue.",
    review: "Ta semaine est prête",
    reviewBody: "On la regarde ensemble ?",
    tripSoon: "{title} dans une semaine",
    tripTomorrow: "{title} demain",
    pack: "{count, plural, =0 {Jette un œil à ton voyage.} one {Il reste # chose à prendre.} other {Il reste # choses à prendre.}}",
    ask: {
      title: "Je te prépare ta journée chaque matin",
      hint: "À quelle heure ?",
      enable: "Me prévenir",
      later: "Plus tard",
    },
    settings: {
      title: "Notifications",
      off: "Un mot le matin, un le soir. Jamais plus de deux par jour.",
      enable: "Activer",
      open: "Ouvrir les réglages du téléphone",
      morning: "Ta journée, le matin",
      checkin: "Le check-in, le soir",
      review: "Ta semaine, le dimanche soir",
      trips: "Avant un voyage",
      workout: "À l'heure de la séance",
      workoutHint: "Vers 14 h ou 18 h, à la place du matin.",
      streak: "Série en danger",
    },
    remove: {
      action: "Supprimer mon compte",
      title: "Supprimer ton compte ?",
      body: "Tout est effacé pour de bon, sur l'app et sur le web.",
      confirm: "Tout supprimer",
      keep: "Garder mon compte",
      error: "La suppression n'a pas marché. Réessaie.",
    },
  },
  en: {
    channel: "Your day",
    morning: "Your day",
    free: "Nothing planned, the day is yours.",
    care: "A health appointment to remember.",
    coupleDate: {
      today: "An important date today.",
      soon: "An important date in 3 days.",
    },
    at: {
      MORNING: "{title} this morning",
      AFTERNOON: "{title} this afternoon",
      EVENING: "{title} tonight",
    },
    habits: "{count, plural, one {# habit} other {# habits}}",
    habitsOnly:
      "{count, plural, one {# habit is waiting for you.} other {# habits are waiting for you.}}",
    tasks: "{count, plural, one {# thing to do} other {# things to do}}",
    workout: "{title}, {minutes} min",
    workoutNow: "Now is a good time.",
    evening: "How was your day?",
    eveningBody: "Tell it in two minutes.",
    streak: "Your streak is waiting",
    streakBody: "One small action and your streak goes on.",
    review: "Your week is ready",
    reviewBody: "Shall we look at it together?",
    tripSoon: "{title} in a week",
    tripTomorrow: "{title} tomorrow",
    pack: "{count, plural, =0 {Have a look at your trip.} one {# thing left to pack.} other {# things left to pack.}}",
    ask: {
      title: "I get your day ready every morning",
      hint: "What time?",
      enable: "Notify me",
      later: "Later",
    },
    settings: {
      title: "Notifications",
      off: "A word in the morning, one in the evening. Never more than two a day.",
      enable: "Turn on",
      open: "Open phone settings",
      morning: "Your day, in the morning",
      checkin: "Check-in, in the evening",
      review: "Your week, on Sunday evening",
      trips: "Before a trip",
      workout: "When it's workout time",
      workoutHint: "Around 2 pm or 6 pm, instead of the morning one.",
      streak: "Streak at risk",
    },
    remove: {
      action: "Delete my account",
      title: "Delete your account?",
      body: "Everything is erased for good, in the app and on the web.",
      confirm: "Delete everything",
      keep: "Keep my account",
      error: "Deletion didn't work. Try again.",
    },
  },
};

export type NotificationTexts = (typeof NOTIFICATIONS_MESSAGES)["fr"];

/** Hors composant (programmation en arrière-plan) : la langue du moment. */
export const notificationTexts = (): NotificationTexts =>
  NOTIFICATIONS_MESSAGES[deviceLocale];

export function useNotificationsT() {
  return NOTIFICATIONS_MESSAGES[deviceLocale];
}
