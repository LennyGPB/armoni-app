import { deviceLocale } from "@/i18n";
import { ONBOARDING_MESSAGES } from "@/i18n/onboarding-messages";

import { ASPIRATIONS } from "./model";

const labels = (locale: "fr" | "en"): Record<string, string> =>
  ONBOARDING_MESSAGES[locale].options.aspirations;

/**
 * Clé d'une aspiration enregistrée : déjà une clé (« fit »), ou son libellé FR / EN
 * (l'IA cite le libellé anglais). Un texte libre est rendu tel quel.
 */
export function aspirationKey(value: string): string {
  const text = value.trim().toLowerCase();
  return (
    ASPIRATIONS.find((key) =>
      [key, labels("fr")[key], labels("en")[key]].some(
        (name) => name.toLowerCase() === text,
      ),
    ) ?? value
  );
}

/** Aspiration dans la langue de l'app. */
export function aspirationLabel(value: string): string {
  const key = aspirationKey(value);
  return ASPIRATIONS.some((a) => a === key) ? labels(deviceLocale)[key] : value;
}
