import { useSyncExternalStore } from "react";

import { PREF_KEYS, readPref, writePref } from "@/lib/prefs";

import type { ReminderKind, ReminderPrefs } from "./plan";

/** Séance et série : seulement si on les demande. */
const DEFAULTS: ReminderPrefs = {
  morning: true,
  checkin: true,
  review: true,
  trips: true,
  workout: false,
  streak: false,
};

function load(): ReminderPrefs {
  const prefs = { ...DEFAULTS };
  try {
    const stored = JSON.parse(readPref(PREF_KEYS.reminders) ?? "{}") as Record<
      string,
      unknown
    >;
    for (const key of Object.keys(DEFAULTS) as ReminderKind[]) {
      const value = stored[key];
      if (typeof value === "boolean") prefs[key] = value;
    }
  } catch {
    // Réglage illisible : les valeurs par défaut.
  }
  return prefs;
}

let current = load();
const listeners = new Set<() => void>();

export const reminderPrefs = () => current;

export function setReminderPref(kind: ReminderKind, value: boolean) {
  current = { ...current, [kind]: value };
  writePref(PREF_KEYS.reminders, JSON.stringify(current));
  listeners.forEach((listener) => listener());
}

export function useReminderPrefs(): ReminderPrefs {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, reminderPrefs);
}
