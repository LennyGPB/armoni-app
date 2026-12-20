import { deviceLocale } from "./index";

/** Textes du widget de l'écran d'accueil du téléphone. */
const WIDGET_MESSAGES = {
  fr: {
    today: "Aujourd'hui",
    allDone: "Tout est fait",
    seeList: "Voir la liste",
    free: "Rien de prévu. Profite.",
    signedOut: "Connecte-toi pour voir ta journée.",
    offline: "Pas de réseau. Touche pour réessayer.",
    talk: "Parler à Armoni",
    open: "Ouvrir Armoni",
    check: "Cocher « {title} »",
    uncheck: "Décocher « {title} »",
    setting: "Widget",
    add: "Ajouter",
    manual:
      "Appuie longtemps sur l'écran d'accueil de ton téléphone, puis Widgets, puis Armoni.",
  },
  en: {
    today: "Today",
    allDone: "All done",
    seeList: "See the list",
    free: "Nothing planned. Enjoy.",
    signedOut: "Sign in to see your day.",
    offline: "No connection. Tap to retry.",
    talk: "Talk to Armoni",
    open: "Open Armoni",
    check: "Check “{title}”",
    uncheck: "Uncheck “{title}”",
    setting: "Widget",
    add: "Add",
    manual:
      "Press and hold your phone's home screen, then Widgets, then Armoni.",
  },
};

export const widgetMessages = () => WIDGET_MESSAGES[deviceLocale];
