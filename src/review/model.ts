import { useQuery } from "@tanstack/react-query";

import { deviceLocale } from "@/i18n";
import { api } from "@/lib/api";
import { formatIcu } from "@/lib/icu";

/** Miroir de armoni-api/src/review (facts.ts, service.ts, ai.ts). */
export type QuestMetric =
  | "READING_DAYS"
  | "WORKOUTS"
  | "HABIT_CHECKS"
  | "MEALS_COOKED"
  | "TASKS_DONE"
  | "CHECKINS"
  | "ACTIVE_DAYS"
  | "NO_SPEND_WEEKEND"
  | "CALM_DAYS"
  | "NIGHTS";

export type Figure = {
  key:
    | "spent"
    | "workouts"
    | "workoutMinutes"
    | "readingDays"
    | "pages"
    | "habitRate"
    | "mealsCooked"
    | "tasksDone"
    | "checkins";
  current: number;
  previous: number;
  unit: "money" | "count" | "minutes" | "percent";
};

export type Adjustment =
  | { kind: "frequency"; timesPerWeek: number }
  | { kind: "duration"; minutes: number }
  | { kind: "pause" };

export type Observation =
  | {
      kind: "readingMoment";
      moment: "morning" | "afternoon" | "evening" | "night";
      percent: number;
    }
  | { kind: "energyWorkout"; withWorkout: number; withoutWorkout: number }
  | { kind: "weekendSpending"; percent: number };

export type ReviewFacts = {
  weekStart: string;
  weekEnd: string;
  currency: string;
  figures: Figure[];
  highlights: {
    bestHabit: { name: string; checks: number } | null;
    topCategory: { category: string; amount: number } | null;
    booksFinished: string[];
  };
  progress: {
    xpWeek: number;
    level: number;
    streakDays: number;
    questsDone: { title: string; xp: number }[];
    questsFailed: { title: string }[];
    badges: string[];
  } | null;
  lingering: {
    tasks: {
      id: string;
      title: string;
      day: string;
      overdueDays: number;
      postponed: number;
    }[];
    habits: {
      id: string;
      name: string;
      regularityPercent: number;
      adjustment: Adjustment;
    }[];
  };
  observations: Observation[];
  nextWeek: {
    tasks: { title: string; day: string }[];
    plannedSessions: number;
    trips: { title: string; startDay: string }[];
    mealPlanReady: boolean | null;
    envelope: number | null;
  };
};

export type IntentionDraft = {
  metric: QuestMetric;
  target: number;
  title: string;
};

export type ReviewView = {
  id: string;
  weekStart: string;
  status: "PENDING" | "DONE" | "SKIPPED";
  facts: ReviewFacts;
  summary: string;
  proposals: IntentionDraft[];
};

export type ReviewPayload =
  | { available: false; review: null }
  | {
      available: true;
      today: string;
      weekEnd: string | null;
      review: ReviewView | null;
    };

export const REVIEW_KEY = ["review"] as const;

/** Le premier chargement écrit le bilan avec l'IA : jusqu'à ~40 s. */
export function useReview() {
  return useQuery({
    queryKey: REVIEW_KEY,
    queryFn: () => api<ReviewPayload>("/views/review", { timeout: 60_000 }),
    staleTime: Infinity,
  });
}

export const fmt = (
  template: string,
  values: Record<string, string | number> = {},
) => formatIcu(template, values, deviceLocale);

export function dayLabel(day: string, weekday = true) {
  return new Intl.DateTimeFormat(deviceLocale, {
    ...(weekday ? { weekday: "long" } : {}),
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${day}T12:00:00Z`));
}

export function shiftDay(day: string, days: number) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
