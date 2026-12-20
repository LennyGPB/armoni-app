import { deviceLocale } from "./index";

/** Textes du profil écrits pour l'app. */
const MESSAGES = {
  fr: {
    you: "Toi",
    settings: "Réglages",
    level: "Niveau {level}",
    about: "Ce qu’Armoni sait de toi",
    more: "Lire la suite",
    less: "Réduire",
    modulesHint: "Touche un module pour l’activer ou le régler.",
    on: "Actif",
    off: "Activer",
    open: "Ouvrir",
    answers: "Modifier mes réponses",
    turnOff: "Désactiver",
    turnOffHint: "Tes données sont gardées.",
    day: "Ta journée",
    colors: "Couleur d’Armoni",
    language: "Langue et fuseau",
  },
  en: {
    you: "You",
    settings: "Settings",
    level: "Level {level}",
    about: "What Armoni knows about you",
    more: "Read more",
    less: "Show less",
    modulesHint: "Tap a module to turn it on or set it up.",
    on: "On",
    off: "Turn on",
    open: "Open",
    answers: "Edit my answers",
    turnOff: "Turn off",
    turnOffHint: "Your data is kept.",
    day: "Your day",
    colors: "Armoni’s color",
    language: "Language and time zone",
  },
};

export const useProfileOwnT = () => MESSAGES[deviceLocale];
