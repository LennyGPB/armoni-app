import {
  useMutation,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";

import { BRIEF_KEY, HOME_KEY } from "@/home/model";
import { deviceLocale } from "@/i18n";
import { formatIcu } from "@/lib/icu";

/** Outils communs aux modules Mental, Sommeil, Animaux et Couple. */

export const fmt = (
  template: string,
  values: Record<string, string | number> = {},
) => formatIcu(template, values, deviceLocale);

/**
 * Écriture d'un module : l'écran change tout de suite (`patch`), puis se recale sur le serveur ;
 * les cartes et l'accueil suivent. `brief` : le brief du jour en dépend aussi (heures).
 */
export function useLifeMutation<Page, V = void, R = unknown>(
  key: QueryKey,
  request: (vars: V) => Promise<R>,
  patch?: (page: Page, vars: V) => Page,
  { brief = false }: { brief?: boolean } = {},
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: request,
    onMutate: async (vars: V) => {
      if (!patch) return undefined;
      await client.cancelQueries({ queryKey: key });
      const before = client.getQueryData<Page>(key);
      if (before) client.setQueryData<Page>(key, patch(before, vars));
      return before;
    },
    onError: (_error, _vars, before) => {
      if (before) client.setQueryData(key, before);
    },
    onSettled: () => {
      // Deux touchers rapprochés : on attend le dernier pour relire.
      if (client.isMutating({ mutationKey: key }) > 1) return;
      void client.invalidateQueries({ queryKey: key });
      void client.invalidateQueries({ queryKey: HOME_KEY });
      void client.invalidateQueries({ queryKey: ["cards"] });
      if (brief) void client.invalidateQueries({ queryKey: BRIEF_KEY });
    },
    mutationKey: key,
  });
}

/** Jour local (AAAA-MM-JJ) → « lun. 3 mars » (options au choix). */
export const formatDay = (
  day: string,
  options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    day: "numeric",
    month: "short",
  },
) =>
  new Intl.DateTimeFormat(deviceLocale, { ...options, timeZone: "UTC" }).format(
    new Date(`${day}T12:00:00Z`),
  );

/** 390 → « 6 h 30 » (« 6h 30m » en anglais). */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (deviceLocale === "en") return m ? `${h}h ${m}m` : `${h}h`;
  if (h === 0) return `${m} min`;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
}

/** « 23:30 » + 45 → « 00:15 ». */
export function shiftClock(time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = (((h * 60 + m + minutes) % 1440) + 1440) % 1440;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

/** Durée entre deux heures, minuit compris. */
export const minutesBetween = (from: string, to: string) => {
  const at = (time: string) => {
    const [h, m] = time.split(":").map(Number);
    return h * 60 + m;
  };
  return (at(to) - at(from) + 1440) % 1440;
};
