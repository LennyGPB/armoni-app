import "./quiet";

import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { useCallback, useEffect, useState } from "react";
import { AppState, Platform } from "react-native";

import { deviceLocale } from "@/i18n";
import { notificationTexts } from "@/i18n/notifications-messages";
import { api } from "@/lib/api";

import { planReminders, type PlannedReminder, type ReminderPage } from "./plan";
import { reminderPrefs } from "./prefs";

/**
 * Notifications programmées par le téléphone, sans serveur : à chaque ouverture et après chaque
 * action, on efface tout et on reprogramme les 7 prochains jours.
 */
export const supported = Platform.OS === "android" || Platform.OS === "ios";
const CHANNEL = "day";

// App ouverte : pas de bannière par-dessus ce qu'on fait, seulement la liste du téléphone.
if (supported)
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });

export type Permission = "granted" | "ask" | "denied";

const toPermission = (
  status: Notifications.NotificationPermissionsStatus,
): Permission =>
  status.granted ? "granted" : status.canAskAgain ? "ask" : "denied";

/**
 * Canal Android (nom visible dans les réglages du téléphone). Expo Go 58 plante en le créant :
 * sans canal à nous, le système prend celui par défaut.
 */
async function ensureChannel(): Promise<string | undefined> {
  if (Platform.OS !== "android") return undefined;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: notificationTexts().channel,
      importance: AndroidImportance.DEFAULT,
    });
    return CHANNEL;
  } catch {
    return undefined;
  }
}

async function readPermission(): Promise<Permission> {
  if (!supported) return "denied";
  return toPermission(await Notifications.getPermissionsAsync());
}

/** Demande du système. Android exige un canal avant de l'afficher. */
export async function requestPermission(): Promise<Permission> {
  if (!supported) return "denied";
  await ensureChannel();
  return toPermission(
    await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: false },
    }),
  );
}

/** Autorisation du moment, relue au retour des réglages du téléphone. */
export function usePermission() {
  const [permission, setPermission] = useState<Permission | null>(null);
  useEffect(() => {
    const read = () =>
      void readPermission()
        .then(setPermission)
        .catch(() => undefined);
    read();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") read();
    });
    return () => sub.remove();
  }, []);
  const request = useCallback(async () => {
    const next = await requestPermission();
    setPermission(next);
    return next;
  }, []);
  return { permission, request };
}

// Un seul passage à la fois ; un passage dépassé (nouvelle demande, déconnexion) n'écrit rien.
let run = 0;
let queue: Promise<unknown> = Promise.resolve();

export async function scheduleReminders(): Promise<void> {
  if (!supported) return;
  const id = ++run;
  try {
    if ((await readPermission()) !== "granted") return;
    const page = await api<ReminderPage>("/views/reminders");
    const list = planReminders(
      page,
      reminderPrefs(),
      notificationTexts(),
      deviceLocale,
    );
    queue = queue.then(() => write(id, list)).catch(() => undefined);
    await queue;
  } catch {
    // Hors ligne : les rappels déjà programmés restent.
  }
}

async function write(id: number, list: PlannedReminder[]) {
  if (id !== run) return;
  const channelId = await ensureChannel();
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const item of list) {
    if (id !== run) return;
    await Notifications.scheduleNotificationAsync({
      identifier: item.id,
      content: { title: item.title, body: item.body, data: { url: item.url } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: item.date,
        channelId,
      },
    });
  }
}

/** Notification touchée, y compris celle qui vient de lancer l'app. Rend le désabonnement. */
export function onReminderOpened(
  open: (response: Notifications.NotificationResponse) => void,
): () => void {
  if (!supported) return () => undefined;
  const handle = (response: Notifications.NotificationResponse) => {
    // Sinon elle serait rejouée au prochain montage (changement de langue…).
    Notifications.clearLastNotificationResponse();
    open(response);
  };
  const last = Notifications.getLastNotificationResponse();
  if (last) handle(last);
  const sub = Notifications.addNotificationResponseReceivedListener(handle);
  return () => sub.remove();
}

/** Déconnexion ou compte supprimé : plus rien ne part, plus rien n'est affiché. */
export async function cancelReminders(): Promise<void> {
  if (!supported) return;
  run++;
  queue = queue
    .then(async () => {
      await Notifications.cancelAllScheduledNotificationsAsync();
      await Notifications.dismissAllNotificationsAsync();
    })
    .catch(() => undefined);
  await queue;
}
