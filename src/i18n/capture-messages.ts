import { deviceLocale } from "./index";

/** Textes de la photo et du partage vers Armoni, écrits pour l'app. */
const CAPTURE_MESSAGES = {
  fr: {
    camera: "Prendre une photo",
    library: "Choisir une photo",
    remove: "Retirer",
    looking: "Je regarde…",
    reading: "Je lis…",
    hint: "Un mot à ajouter ?",
    addWord: "Ajouter un mot",
    nothing: "Je ne vois pas quoi en faire. Dis-moi en un mot ce que c'est.",
    errors: {
      denied: "Autorise l'appareil photo pour me montrer quelque chose.",
      failed: "Je n'ai pas réussi à ouvrir ça. Réessaie.",
      photo_quota:
        "Tu m'as montré beaucoup de photos aujourd'hui. Écris-le-moi, ou réessaie demain.",
    },
  },
  en: {
    camera: "Take a photo",
    library: "Choose a photo",
    remove: "Remove",
    looking: "I'm looking…",
    reading: "I'm reading…",
    hint: "Anything to add?",
    addWord: "Add a word",
    nothing: "I'm not sure what to do with this. Tell me in a word what it is.",
    errors: {
      denied: "Allow the camera to show me something.",
      failed: "I couldn't open that. Try again.",
      photo_quota:
        "You've shown me a lot of photos today. Type it, or try again tomorrow.",
    },
  },
};

export const useCaptureT = () => CAPTURE_MESSAGES[deviceLocale];
