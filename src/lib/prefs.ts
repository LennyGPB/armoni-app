import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/**
 * Préférences d'affichage gardées sur l'appareil (thème, accent, langue).
 * Lecture synchrone : appliquées dès le premier rendu, sans flash.
 * Trousseau natif (SecureStore) ; sur le web (aperçu de développement), localStorage.
 */
export const PREF_KEYS = {
  themeMode: "armoni.themeMode",
  accent: "armoni.accent",
  locale: "armoni.locale",
  reminders: "armoni.reminders",
  /** Dernier email connecté : déjà rempli à la prochaine connexion. */
  lastEmail: "armoni.lastEmail",
} as const;

type PrefKey = (typeof PREF_KEYS)[keyof typeof PREF_KEYS];

export function readPref(key: PrefKey): string | null {
  try {
    return Platform.OS === "web"
      ? (globalThis.localStorage?.getItem(key) ?? null)
      : SecureStore.getItem(key);
  } catch {
    return null;
  }
}

export function removePref(key: PrefKey): void {
  if (Platform.OS === "web") globalThis.localStorage?.removeItem(key);
  else void SecureStore.deleteItemAsync(key).catch(() => undefined);
}

export function writePref(key: PrefKey, value: string): void {
  try {
    if (Platform.OS === "web") globalThis.localStorage?.setItem(key, value);
    else SecureStore.setItem(key, value);
  } catch {
    // Préférence non enregistrée : elle s'applique quand même jusqu'au prochain lancement.
  }
}
