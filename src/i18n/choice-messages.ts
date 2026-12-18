import { deviceLocale } from "./index";

/** Textes des champs de choix (écrits pour l'app, pas repris de fluid-web). */
const CHOICE_MESSAGES = {
  fr: { slide: "Glisse la goutte" },
  en: { slide: "Slide the drop" },
};

export function useChoiceT() {
  return CHOICE_MESSAGES[deviceLocale];
}
