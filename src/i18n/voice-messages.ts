import { deviceLocale } from "./index";

/** Textes de la saisie vocale, écrits pour l'app. */
const VOICE_MESSAGES = {
  fr: {
    listening: "Je t'écoute…",
    speak: "Touche pour parler",
    stop: "Arrêter l'écoute",
    settings: "Ouvrir les réglages",
    errors: {
      denied: "Autorise le micro pour me parler.",
      network: "Pas de réseau pour t'écouter. Réessaie ou écris.",
      failed: "Je n'ai pas réussi à t'écouter. Réessaie ou écris.",
    },
  },
  en: {
    listening: "I'm listening…",
    speak: "Tap to speak",
    stop: "Stop listening",
    settings: "Open settings",
    errors: {
      denied: "Allow the microphone to talk to me.",
      network: "No network to listen. Try again or type.",
      failed: "I couldn't hear you. Try again or type.",
    },
  },
};

export function useVoiceT() {
  return VOICE_MESSAGES[deviceLocale];
}
