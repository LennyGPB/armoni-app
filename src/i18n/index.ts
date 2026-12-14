import { getLocales } from "expo-localization";

import { en, fr, type Messages } from "./messages";

export type Locale = "fr" | "en";

/** Langue de l'appareil (français par défaut). */
export const deviceLocale: Locale =
  getLocales()[0]?.languageCode === "en" ? "en" : "fr";

const MESSAGES: Record<Locale, Messages> = { fr, en };

/** Textes dans la langue de l'appareil (la langue du profil prendra le relais plus tard). */
export function useT(): Messages {
  return MESSAGES[deviceLocale];
}

export const deviceTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
