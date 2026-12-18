import { deviceLocale } from "./index";

/** Textes de l'accueil de l'onboarding (écrits pour l'app, pas repris de fluid-web). */
const WELCOME_MESSAGES = {
  fr: {
    title: "Dis-moi tout.",
    subtitle: "Je m'occupe du reste.",
    expense: { say: "12 € au café", filed: "Budget" },
    reading: { say: "J'ai lu 20 pages de Dune", filed: "Lecture" },
    task: { say: "Rappelle-moi d'appeler maman", filed: "À faire" },
    sport: { say: "Séance jambes demain matin", filed: "Sport" },
  },
  en: {
    title: "Tell me everything.",
    subtitle: "I'll handle the rest.",
    expense: { say: "€12 at the café", filed: "Budget" },
    reading: { say: "Read 20 pages of Dune", filed: "Reading" },
    task: { say: "Remind me to call mom", filed: "To do" },
    sport: { say: "Leg day tomorrow morning", filed: "Sport" },
  },
};

export function useWelcomeT() {
  return WELCOME_MESSAGES[deviceLocale];
}
