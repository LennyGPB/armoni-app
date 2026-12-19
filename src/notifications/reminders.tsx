import { useQueryClient } from "@tanstack/react-query";
import type { NotificationResponse } from "expo-notifications";
import { router, type Href } from "expo-router";
import { useEffect } from "react";
import { AppState } from "react-native";

import { onReminderOpened, scheduleReminders, supported } from "./schedule";

/**
 * Monté une fois le compte prêt : reprogramme à l'ouverture, au retour dans l'app et après chaque
 * action réussie ; ouvre le bon écran quand on touche une notification.
 */
export function Reminders() {
  const client = useQueryClient();

  useEffect(() => {
    if (!supported) return;
    void scheduleReminders();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const unsubscribe = client.getMutationCache().subscribe((event) => {
      if (event.type !== "updated" || event.action.type !== "success") return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void scheduleReminders(), 1500);
    });
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void scheduleReminders();
    });
    return () => {
      if (timer) clearTimeout(timer);
      unsubscribe();
      sub.remove();
    };
  }, [client]);

  useEffect(
    () =>
      onReminderOpened((response: NotificationResponse) => {
        const url = response.notification.request.content.data?.url;
        if (typeof url === "string" && url.startsWith("/"))
          router.navigate(url as Href);
      }),
    [],
  );

  return null;
}
