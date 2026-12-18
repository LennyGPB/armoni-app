import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { HOME_KEY } from "@/home/model";
import { deviceLocale } from "@/i18n";
import { api } from "@/lib/api";
import { formatIcu } from "@/lib/icu";

/** Miroir de armoni-api/src/modules/sport (types, service, week) et src/views/sport.views.ts. */
export type SportMoment = "MORNING" | "AFTERNOON" | "EVENING";

export type Exercise = {
  key: string;
  name: string;
  description: string;
  kind: "strength" | "cardio" | "mobility";
  sets: number;
  reps: number | null;
  durationSec: number | null;
  weightKg: number | null;
  restSec: number;
};

export type PlanSession = {
  id: string;
  /** 1 = lundi … 7 = dimanche. */
  day: number;
  title: string;
  focus: string;
  durationMin: number;
  moment: SportMoment | null;
  exercises: Exercise[];
  /** Créée ou modifiée par l'utilisateur : l'IA n'y touche pas. */
  custom?: boolean;
};

/** Exercice écrit par l'utilisateur (l'API en déduit la clé, et le type s'il manque). */
export type ExerciseInput = Omit<Exercise, "key" | "kind"> & {
  kind?: Exercise["kind"];
};

export type TodaySession = PlanSession & { moved: boolean; light: boolean };

export type WeekDayStatus =
  "done" | "free" | "today" | "upcoming" | "missed" | "rest";

export type SportPage = {
  today: string;
  hasPlan: boolean;
  session: TodaySession | null;
  todayDone: boolean;
  week: {
    days: {
      day: string;
      status: WeekDayStatus;
      session: PlanSession | null;
      moved: boolean;
    }[];
    done: number;
    planned: number;
  };
  records: {
    exerciseKey: string;
    exerciseName: string;
    kind: "weight" | "reps" | "duration";
    value: number;
    date: string;
  }[];
  progress: {
    key: string;
    name: string;
    unit: "kg" | "reps" | "s" | "km";
    points: { day: string; value: number }[];
  }[];
};

export type ProgramPage = {
  plan: {
    sessions: PlanSession[];
    note: string | null;
    instruction: string | null;
    createdAt: string;
  } | null;
  settings: {
    preferredDays: number[];
    maxMinutes: number | null;
    careAreas: string | null;
  };
};

export type HistoryEntry = {
  id: string;
  date: string;
  title: string;
  kind: "PLANNED" | "FREE";
  durationMin: number | null;
  distanceKm: number | null;
  sets: number;
};

export type PlanResult =
  | { ok: true }
  | { ok: false; error: "unauthorized" | "invalid" | "rate_limited" | "ai" };

export type WorkoutRecap = {
  id: string;
  setsDone: number;
  records: {
    exerciseKey: string;
    exerciseName: string;
    kind: "weight" | "reps" | "duration";
    value: number;
  }[];
  progressed: string[];
};

export type SaveWorkoutResult =
  | ({ ok: true } & WorkoutRecap)
  | { ok: false; error: "unauthorized" | "invalid" };

export const SPORT_KEY = ["sport"] as const;

export function useSport() {
  return useQuery({
    queryKey: SPORT_KEY,
    queryFn: () => api<SportPage>("/views/sport"),
  });
}

export function useProgram() {
  return useQuery({
    queryKey: [...SPORT_KEY, "program"],
    queryFn: () => api<ProgramPage>("/views/sport/program"),
  });
}

export function useHistory() {
  return useQuery({
    queryKey: [...SPORT_KEY, "history"],
    queryFn: () => api<{ entries: HistoryEntry[] }>("/views/sport/history"),
  });
}

/** Après une écriture : le module, les cartes et l'accueil se rechargent. */
export function useSportMutation<V, R>(request: (vars: V) => Promise<R>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSettled: () => {
      void client.invalidateQueries({ queryKey: SPORT_KEY });
      void client.invalidateQueries({ queryKey: HOME_KEY });
      void client.invalidateQueries({ queryKey: ["cards"] });
    },
  });
}

export const fmt = (
  template: string,
  values: Record<string, string | number> = {},
) => formatIcu(template, values, deviceLocale);

const capitalize = (text: string) =>
  text.charAt(0).toLocaleUpperCase(deviceLocale) + text.slice(1);

/** Nom du jour (1 = lundi), dans la langue de l'appareil. */
export function weekdayName(day: number, style: "long" | "short" = "long") {
  return capitalize(
    new Intl.DateTimeFormat(deviceLocale, {
      weekday: style,
      timeZone: "UTC",
    }).format(new Date(Date.UTC(2026, 0, 4 + day))),
  );
}

/** Date locale `YYYY-MM-DD` formatée. */
export function formatDay(day: string, options: Intl.DateTimeFormatOptions) {
  return capitalize(
    new Intl.DateTimeFormat(deviceLocale, {
      ...options,
      timeZone: "UTC",
    }).format(new Date(`${day}T12:00:00Z`)),
  );
}

/** Objectif d'un exercice : « 3 × 10 · 20 kg », « 3 × 30 s » ou « 20 min ». */
export function target(
  exercise: Pick<Exercise, "sets" | "reps" | "durationSec" | "weightKg">,
): string {
  const seconds = exercise.durationSec ?? 0;
  const time =
    seconds >= 120 ? `${Math.round(seconds / 60)} min` : `${seconds} s`;
  return [
    exercise.reps !== null
      ? `${exercise.sets} × ${exercise.reps}`
      : exercise.sets === 1
        ? time
        : `${exercise.sets} × ${time}`,
    exercise.weightKg ? `${exercise.weightKg} kg` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export const unitKey = (kind: "weight" | "reps" | "duration") =>
  kind === "weight" ? "kg" : kind === "duration" ? "s" : "reps";
