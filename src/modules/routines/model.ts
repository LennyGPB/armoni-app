import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { deviceLocale } from "@/i18n";
import { HOME_KEY } from "@/home/model";
import { api } from "@/lib/api";
import { formatIcu } from "@/lib/icu";
import { rpc, rpcOk } from "@/lib/rpc";

/** Miroir de armoni-api/src/modules/routines (types, service). */
export const HABIT_FREQUENCIES = ["DAILY", "WEEKLY", "WEEKDAYS"] as const;
export type HabitFrequency = (typeof HABIT_FREQUENCIES)[number];
export const HABIT_MOMENTS = ["MORNING", "AFTERNOON", "EVENING"] as const;
export type HabitMoment = (typeof HABIT_MOMENTS)[number];
export type HabitStatus = "ACTIVE" | "PAUSED" | "ARCHIVED";
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
export const DURATIONS = [5, 10, 15, 20, 30, 45, 60] as const;

export type DayStatus = "done" | "joker" | "missed" | "off" | "pending";
export type Adjustment =
  | { kind: "frequency"; timesPerWeek: number }
  | { kind: "duration"; minutes: number }
  | { kind: "pause" };

export type HabitView = {
  id: string;
  name: string;
  frequency: HabitFrequency;
  timesPerWeek: number | null;
  weekdays: number[];
  moment: HabitMoment | null;
  targetMinutes: number | null;
  aspiration: string | null;
  status: HabitStatus;
  /** Premier jour suivi : avant, une coche ne compterait pas. */
  startDay: string;
  /** En pause pour un voyage, jusqu'à ce jour compris (absent d'une API plus ancienne). */
  pausedUntil?: string | null;
  dueToday: boolean;
  doneToday: boolean;
  streak: {
    current: number;
    best: number;
    unit: "days" | "weeks";
    jokersLeft: number;
    atRisk: boolean;
  };
  calendar: { day: string; status: DayStatus }[];
  regularity: number;
  adjustment: Adjustment | null;
};

export type HabitInput = {
  name: string;
  frequency: HabitFrequency;
  timesPerWeek: number;
  weekdays: number[];
  moment: HabitMoment | null;
  targetMinutes: number | null;
  aspiration: string | null;
};

export type HabitIdea = {
  name: string;
  frequency: HabitFrequency;
  timesPerWeek: number | null;
  weekdays: number[];
  moment: HabitMoment | null;
  targetMinutes: number | null;
  aspiration: string | null;
};

export type RoutinesPage = {
  today: string;
  habits: HabitView[];
  aspirations: string[];
};
export type HabitPage = {
  today: string;
  habit: HabitView;
  checks: { day: string; source: string }[];
  aspirations: string[];
};

export const ROUTINES_KEY = ["routines"] as const;

export function useRoutines() {
  return useQuery({
    queryKey: ROUTINES_KEY,
    queryFn: () => api<RoutinesPage>("/views/routines"),
  });
}

export function useHabit(id: string) {
  return useQuery({
    queryKey: [...ROUTINES_KEY, id],
    queryFn: () => api<HabitPage>(`/views/routines/${id}`),
  });
}

/** Après une écriture : la liste, la fiche et l'accueil se rechargent. */
export function useRoutinesMutation<V>(request: (vars: V) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ROUTINES_KEY });
      void client.invalidateQueries({ queryKey: HOME_KEY });
      void client.invalidateQueries({ queryKey: ["cards"] });
    },
  });
}

/** Coche optimiste sur la liste du jour. */
export function useToggleHabit() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ habitId, done }: { habitId: string; done: boolean }) =>
      rpcOk("routines", "toggleHabitCheck", { habitId, done }),
    onMutate: async ({ habitId, done }) => {
      await client.cancelQueries({ queryKey: ROUTINES_KEY, exact: true });
      const previous = client.getQueryData<RoutinesPage>(ROUTINES_KEY);
      if (previous)
        client.setQueryData<RoutinesPage>(ROUTINES_KEY, {
          ...previous,
          habits: previous.habits.map((h) =>
            h.id === habitId ? { ...h, doneToday: done } : h,
          ),
        });
      return { previous };
    },
    onError: (_e, _v, context) => {
      if (context?.previous)
        client.setQueryData(ROUTINES_KEY, context.previous);
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ROUTINES_KEY });
      void client.invalidateQueries({ queryKey: HOME_KEY });
      void client.invalidateQueries({ queryKey: ["cards"] });
    },
  });
}

/** Coche d'un des derniers jours sur la fiche : affichée tout de suite, la série suit. */
export function useCheckDay(habitId: string) {
  const client = useQueryClient();
  const key = [...ROUTINES_KEY, habitId];
  return useMutation({
    mutationKey: key,
    mutationFn: ({ day, done }: { day: string; done: boolean }) =>
      rpcOk("routines", "toggleHabitCheck", { habitId, day, done }),
    onMutate: async ({ day, done }) => {
      await client.cancelQueries({ queryKey: key });
      client.setQueryData<HabitPage>(
        key,
        (page) =>
          page && {
            ...page,
            habit: {
              ...page.habit,
              doneToday: day === page.today ? done : page.habit.doneToday,
              calendar: page.habit.calendar.map((d) =>
                d.day === day
                  ? {
                      day,
                      status: done
                        ? "done"
                        : day === page.today
                          ? "pending"
                          : "off",
                    }
                  : d,
              ),
            },
          },
      );
    },
    onSettled: () => {
      // Plusieurs jours touchés à la suite : on recharge après le dernier.
      if (client.isMutating({ mutationKey: key }) > 1) return;
      void client.invalidateQueries({ queryKey: ROUTINES_KEY });
      void client.invalidateQueries({ queryKey: HOME_KEY });
      void client.invalidateQueries({ queryKey: ["cards"] });
    },
  });
}

export const suggestIdeas = () =>
  rpc<HabitIdea[]>("routines", "suggestHabitIdeas");

export const fmt = (
  template: string,
  values: Record<string, string | number> = {},
) => formatIcu(template, values, deviceLocale);

/** Jours abrégés (1 = lundi), dans la langue de l'appareil. */
export function weekdayShort(day: number): string {
  return new Intl.DateTimeFormat(deviceLocale, {
    weekday: "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2026, 0, 4 + day)));
}

export function toInput(habit: HabitView): HabitInput {
  return {
    name: habit.name,
    frequency: habit.frequency,
    timesPerWeek: habit.timesPerWeek ?? 3,
    weekdays: habit.weekdays.length > 0 ? habit.weekdays : [1, 3, 5],
    moment: habit.moment,
    targetMinutes: habit.targetMinutes,
    aspiration: habit.aspiration,
  };
}

/** « Tous les jours », « 3 fois par semaine », « Le lun., mer. » (textes du module). */
export function describeFrequency(
  habit: Pick<HabitView, "frequency" | "timesPerWeek" | "weekdays">,
  t: {
    frequencyDaily: string;
    frequencyWeekly: string;
    frequencyWeekdays: string;
  },
): string {
  return habit.frequency === "WEEKLY"
    ? fmt(t.frequencyWeekly, { count: habit.timesPerWeek ?? 1 })
    : habit.frequency === "WEEKDAYS"
      ? fmt(t.frequencyWeekdays, {
          days: habit.weekdays.map(weekdayShort).join(", "),
        })
      : t.frequencyDaily;
}
