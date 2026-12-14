import { getLocales } from "expo-localization";

import { PREF_KEYS, readPref } from "@/lib/prefs";

import { en, fr, type Messages } from "./messages";

export type Locale = "fr" | "en";

/** Langue du système (français par défaut). */
export const systemLocale: Locale =
  getLocales()[0]?.languageCode === "en" ? "en" : "fr";

const storedLocale = readPref(PREF_KEYS.locale);

/**
 * Langue de l'app : celle choisie dans le profil (gardée sur l'appareil), sinon celle du système.
 * Lue une fois au lancement : changer de langue recharge l'app (voir profil).
 */
export const deviceLocale: Locale =
  storedLocale === "fr" || storedLocale === "en" ? storedLocale : systemLocale;

const MESSAGES: Record<Locale, Messages> = { fr, en };

/** Textes dans la langue de l'app. */
export function useT(): Messages {
  return MESSAGES[deviceLocale];
}

export const deviceTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
