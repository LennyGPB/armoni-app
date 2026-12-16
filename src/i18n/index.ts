import { getLocales } from "expo-localization";

import { useSyncExternalStore } from "react";

import { PREF_KEYS, readPref, writePref } from "@/lib/prefs";

import { en, fr, type Messages } from "./messages";

export type Locale = "fr" | "en";

/** Langue du système (français par défaut). */
export const systemLocale: Locale =
  getLocales()[0]?.languageCode === "en" ? "en" : "fr";

const storedLocale = readPref(PREF_KEYS.locale);

/**
 * Langue de l'app : celle choisie dans le profil (gardée sur l'appareil), sinon celle du système.
 * Liaison vivante : `setLocale` la change, et la racine remonte l'arbre (`useLocale`) pour
 * que tous les textes suivent, sans recharger l'app.
 */
export let deviceLocale: Locale =
  storedLocale === "fr" || storedLocale === "en" ? storedLocale : systemLocale;

const listeners = new Set<() => void>();

export function setLocale(next: Locale) {
  if (next === deviceLocale) return;
  writePref(PREF_KEYS.locale, next);
  deviceLocale = next;
  listeners.forEach((listener) => listener());
}

/** Langue courante, réactive (à la racine : clé de remontage de l'arbre). */
export function useLocale(): Locale {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => deviceLocale,
  );
}

const MESSAGES: Record<Locale, Messages> = { fr, en };

/** Textes dans la langue de l'app. */
export function useT(): Messages {
  return MESSAGES[deviceLocale];
}

export const deviceTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
