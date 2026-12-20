import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { deviceLocale, deviceTimeZone } from "@/i18n";
import { HOME_MESSAGES, type HomeMessages } from "@/i18n/home-messages";
import { api } from "@/lib/api";
import { rpcOk } from "@/lib/rpc";
import { formatIcu } from "@/lib/icu";
import type { ModuleKey } from "@/onboarding/model";

export type TaskStatus = "TODO" | "DONE" | "SKIPPED";
export type Moment = "MORNING" | "AFTERNOON" | "EVENING" | "ANYTIME";

export type HomeTask = {
  id: string;
  title: string;
  time: string | null;
  module: ModuleKey | null;
  status: TaskStatus;
};

export type CheckinStep =
  | { kind: "mood" }
  | { kind: "energy" }
  | { kind: "reading"; book: { id: string; title: string } }
  | { kind: "habits"; habits: { id: string; name: string }[] }
  | { kind: "workout"; session: { id: string; title: string } }
  | { kind: "expenses" }
  | { kind: "meal"; meal: { id: string; title: string } }
  | {
      kind: "tasks";
      tasks: { id: string; title: string; time: string | null }[];
    }
  | { kind: "more" };

export type HomeData = {
  today: string;
  firstName: string | null;
  modules: ModuleKey[];
  showCheckin: boolean;
  /** Lundi de la semaine dont le bilan attend (dimanche soir → lundi). */
  reviewWeek: string | null;
  checkin: { done: boolean; steps: CheckinStep[] };
  tasks: HomeTask[];
  overdue: (HomeTask & { day: string })[];
  /** moment : null = n'importe quand (l'API renvoie null, pas "ANYTIME"). */
  habits: { id: string; name: string; moment: Moment | null; done: boolean }[];
  workout: {
    id: string;
    title: string;
    moment: Moment | null;
    durationMin: number | null;
    done: boolean;
  } | null;
  /** Proposition du jour entre deux modules. Absente d'une API plus ancienne. */
  link?: HomeLink | null;
};

/** Miroir de armoni-api/src/home/link.ts. */
export type HomeLink = { id: string } & (
  | { kind: "SLEEP"; from: number; to: number }
  | { kind: "OUTING"; title: string; meal: string }
  | { kind: "TRIP"; title: string; from: string; to: string }
  | { kind: "GIFT"; title: string; inDays: number; gift: string | null }
);

/** Ce qui est fait / à faire aujourd'hui, toutes catégories (hors retards). */
export function dayCount(data: HomeData) {
  const items: { module: ModuleKey | null; done: boolean }[] = [
    ...data.tasks
      .filter((task) => task.status !== "SKIPPED")
      .map((task) => ({ module: task.module, done: task.status === "DONE" })),
    ...(data.workout
      ? [{ module: "SPORT" as const, done: data.workout.done }]
      : []),
    ...data.habits.map((habit) => ({
      module: "ROUTINES" as const,
      done: habit.done,
    })),
  ];
  const done = items.filter((item) => item.done);
  return {
    done: done.length,
    total: items.length,
    /** Module de chaque chose faite (null : une tâche sans module). */
    modules: done.map((item) => item.module),
  };
}

export type BriefSegment = { text: string; strong: boolean };
export type BriefData = {
  id: string;
  read: boolean;
  freeDay: boolean;
  sentences: BriefSegment[][];
};

export const MOODS = [
  "productive",
  "calm",
  "busy",
  "tiring",
  "great",
  "meh",
] as const;

export function useHomeT(): HomeMessages {
  return HOME_MESSAGES[deviceLocale] as HomeMessages;
}

export const fmt = (
  template: string,
  values: Record<string, string | number> = {},
) => formatIcu(template, values, deviceLocale);

export const HOME_KEY = ["home"] as const;
export const BRIEF_KEY = ["brief"] as const;

export function useHome() {
  return useQuery({
    queryKey: HOME_KEY,
    queryFn: () =>
      api<HomeData>(`/home?tz=${encodeURIComponent(deviceTimeZone)}`),
  });
}

/** Le brief peut prendre quelques secondes la première fois (IA) : requête séparée. */
export function useBrief() {
  return useQuery({
    queryKey: BRIEF_KEY,
    queryFn: () => api<BriefData>("/home/brief", { timeout: 45_000 }),
    staleTime: 5 * 60_000,
  });
}

/** Mise à jour optimiste du programme, puis resynchronisation. */
function useHomeMutation<V>(
  request: (vars: V) => Promise<unknown>,
  patch: (data: HomeData, vars: V) => HomeData,
  /** Autres données à recharger (clés des modules). */
  touched: readonly string[] = [],
  /** Même file : deux taps de suite partent dans l'ordre. */
  queue?: string,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: request,
    scope: queue ? { id: queue } : undefined,
    onMutate: async (vars) => {
      await client.cancelQueries({ queryKey: HOME_KEY, exact: true });
      const previous = client.getQueryData<HomeData>(HOME_KEY);
      if (previous) client.setQueryData(HOME_KEY, patch(previous, vars));
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) client.setQueryData(HOME_KEY, context.previous);
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: HOME_KEY });
      for (const key of touched)
        void client.invalidateQueries({ queryKey: [key] });
    },
  });
}

export function useTaskStatus() {
  return useHomeMutation(
    ({ id, status }: { id: string; status: TaskStatus }) =>
      api(`/tasks/${id}/status`, { method: "POST", body: { status } }),
    (data, { id, status }) => ({
      ...data,
      tasks: data.tasks.map((task) =>
        task.id === id ? { ...task, status } : task,
      ),
      // Une tâche en retard faite quitte la liste des retards.
      overdue: data.overdue.filter(
        (task) => task.id !== id || status === "TODO",
      ),
    }),
  );
}

export function useHabitToggle() {
  return useHomeMutation(
    ({ id, done }: { id: string; done: boolean }) =>
      api(`/habits/${id}/today`, { method: "POST", body: { done } }),
    (data, { id, done }) => ({
      ...data,
      habits: data.habits.map((habit) =>
        habit.id === id ? { ...habit, done } : habit,
      ),
    }),
    ["routines", "cards"],
  );
}

/** Séance du programme faite aujourd'hui, ou décochée. */
export function useWorkoutDone() {
  return useHomeMutation(
    ({ id, done }: { id: string; done: boolean }) =>
      rpcOk("sport", "setSessionDoneAction", id, done),
    (data, { id, done }) => ({
      ...data,
      workout:
        data.workout?.id === id ? { ...data.workout, done } : data.workout,
    }),
    ["sport", "routines", "cards"],
    "sport-done",
  );
}

/** Proposition du jour : acceptée (le serveur l'applique) ou écartée, elle disparaît aussitôt. */
export function useAnswerLink() {
  return useHomeMutation(
    (body: { id: string; accepted: boolean }) =>
      api("/home/link", { method: "POST", body }),
    (data) => ({ ...data, link: null }),
    ["sport", "routines", "food", "cards"],
  );
}
