import { deviceLocale } from "./index";

/** Textes du module Mental (écrits pour l'app). Format ICU. */
const MENTAL_MESSAGES = {
  fr: {
    title: "Mental",
    back: "Retour",
    ask: "Comment tu te sens ?",
    moods: ["Très dur", "Difficile", "Moyen", "Bien", "Super"],
    about: "C'est lié à…",
    note: "Un mot là-dessus ?",
    good: "Trois bonnes choses",
    goodPlaceholders: [
      "Une petite chose qui t'a fait du bien",
      "Encore une ?",
      "Une dernière ?",
    ],
    goodAll: "Trois sur trois. Garde ça avec toi.",
    remove: "Retirer « {text} »",
    memory: "Tu t'en souviens ?",
    days: "Tes 14 derniers jours",
    legendMood: "Humeur",
    legendLoad: "Journée chargée",
    insightLower:
      "Les journées chargées te pèsent : {busy} sur 5, contre {light} les autres jours.",
    insightHigher:
      "Les journées bien remplies te vont bien : {busy} sur 5, contre {light} les autres jours.",
    busyTitle: "Grosse journée",
    busyBody:
      "{count, plural, one {# chose prévue} other {# choses prévues}} aujourd'hui. Deux minutes pour souffler avant ?",
    supportTitle: "Je suis là",
    support:
      "Ces jours-ci ont l'air lourds. En parler à quelqu'un de confiance peut aider. Et si ça devient trop dur, le 3114 répond jour et nuit, gratuitement.",
    call: "Appeler le 3114",
    supportUrl: "tel:3114",
    breathe: "Souffler 2 minutes",
    again: "Souffler encore",
    error: "Ça n'a pas marché. Réessaie.",
    breath: {
      title: "Respirer",
      techniques: {
        calm: {
          name: "Calme",
          body: "5 secondes pour inspirer, 5 pour souffler.",
        },
        focus: {
          name: "Concentration",
          body: "Inspire, garde, souffle, pause : 4 secondes chacun.",
        },
        night: {
          name: "Dormir",
          body: "Inspire 4, garde 7, souffle 8. Idéal au lit.",
        },
      },
      in: "Inspire",
      hold: "Garde",
      out: "Souffle",
      rest: "Pause",
      ready: "Installe-toi",
      hint: "Suis la bulle. Le téléphone vibre à chaque changement : tu peux fermer les yeux.",
      start: "Commencer",
      stop: "Arrêter",
      doneTitle: "Voilà, c'est fait.",
      doneBody: "Garde ce calme encore quelques secondes.",
      finish: "Terminer",
      left: "{time} restantes",
    },
  },
  en: {
    title: "Mind",
    back: "Back",
    ask: "How do you feel?",
    moods: ["Very hard", "Hard", "So-so", "Good", "Great"],
    about: "It's about…",
    note: "A word on it?",
    good: "Three good things",
    goodPlaceholders: [
      "One small thing that felt good",
      "Another one?",
      "A last one?",
    ],
    goodAll: "Three out of three. Keep that with you.",
    remove: "Remove “{text}”",
    memory: "Remember this?",
    days: "Your last 14 days",
    legendMood: "Mood",
    legendLoad: "Busy day",
    insightLower:
      "Busy days weigh on you: {busy} out of 5, against {light} on other days.",
    insightHigher:
      "Full days suit you: {busy} out of 5, against {light} on other days.",
    busyTitle: "Busy day",
    busyBody:
      "{count, plural, one {# thing planned} other {# things planned}} today. Two minutes to breathe first?",
    supportTitle: "I'm here",
    support:
      "These days look heavy. Talking to someone you trust can help. If it gets too hard, free helplines answer day and night.",
    call: "Find a helpline",
    supportUrl: "https://findahelpline.com",
    breathe: "Breathe for 2 minutes",
    again: "Breathe again",
    error: "That didn't work. Try again.",
    breath: {
      title: "Breathe",
      techniques: {
        calm: { name: "Calm", body: "5 seconds in, 5 seconds out." },
        focus: { name: "Focus", body: "In, hold, out, pause: 4 seconds each." },
        night: { name: "Sleep", body: "In 4, hold 7, out 8. Perfect in bed." },
      },
      in: "Breathe in",
      hold: "Hold",
      out: "Breathe out",
      rest: "Pause",
      ready: "Settle in",
      hint: "Follow the bubble. The phone vibrates at each change: you can close your eyes.",
      start: "Start",
      stop: "Stop",
      doneTitle: "There, done.",
      doneBody: "Keep this calm for a few more seconds.",
      finish: "Finish",
      left: "{time} left",
    },
  },
};

export const useMentalT = () => MENTAL_MESSAGES[deviceLocale];
