import { useQuery } from "@tanstack/react-query";

import { deviceLocale } from "@/i18n";
import type { ProgressMessages } from "@/i18n/progress-messages";
import { api } from "@/lib/api";
import { formatIcu } from "@/lib/icu";
import type { QuestMetric } from "@/review/model";
import type { ModuleTone } from "@/theme/palette";
import {
  BoltIcon,
  BookIcon,
  CoupleIcon,
  DumbbellIcon,
  FoodIcon,
  LeafIcon,
  ListIcon,
  LotusIcon,
  MoonIcon,
  PawIcon,
  PlaneIcon,
  RepeatIcon,
  SmileIcon,
  WalletIcon,
  type IconComponent,
} from "@/ui/icons";

import { SparkIcon, StarIcon } from "./icons";

/** Miroir de armoni-api/src/progress (service.ts, level.ts, badges.ts) et de /views/progress. */
export type QuestView = {
  id: string;
  metric: QuestMetric;
  title: string;
  target: number;
  xp: number;
  category: string | null;
  origin: "AI" | "INTENTION";
  state: { value: number; target: number; done: boolean; failed: boolean };
};

export type BadgeIconKey =
  | "book"
  | "dumbbell"
  | "leaf"
  | "repeat"
  | "food"
  | "wallet"
  | "plane"
  | "bolt"
  | "star"
  | "smile"
  | "spark"
  | "list"
  | "breath"
  | "moon"
  | "paw"
  | "heart";

export type BadgeView = {
  key: keyof ProgressMessages["badges"]["items"];
  icon: BadgeIconKey;
  tone: ModuleTone | "accent";
  earned: boolean;
  value: number;
  target: number;
  unlockedAt: string | null;
};

export type ProgressPage = {
  today: string;
  level: {
    level: number;
    current: number;
    span: number;
    left: number;
    ratio: number;
    max: boolean;
  };
  tier: keyof ProgressMessages["titles"]["fallback"];
  title: string | null;
  nextThemeLevel: number | null;
  quests: QuestView[];
  streak: {
    current: number;
    todayActive: boolean;
    jokersLeft: number;
    jokersPerMonth: number;
    multiplier: number;
  };
  badges: BadgeView[];
  week: { day: string; xp: number }[];
};

export type QuestDetail = QuestView & {
  weekStart: string;
  counted: { day: string; label: string | null; source: string | null }[];
};

export const PROGRESS_KEY = ["progress"] as const;

export function useProgress() {
  return useQuery({
    queryKey: PROGRESS_KEY,
    queryFn: () => api<ProgressPage>("/views/progress", { timeout: 40_000 }),
  });
}

export function useQuestDetail(id: string | null) {
  return useQuery({
    queryKey: [...PROGRESS_KEY, "quest", id],
    queryFn: () => api<QuestDetail>(`/views/progress/quests/${id}`),
    enabled: id !== null,
  });
}

export const fmt = (
  template: string,
  values: Record<string, string | number> = {},
) => formatIcu(template, values, deviceLocale);

const NO_SPEND = ["food", "leisure", "shopping"] as const;

/** Objectif lisible d'une quête (« 3 séances de sport », « Zéro resto ni café ce week-end »). */
export function questGoal(
  t: ProgressMessages,
  quest: Pick<QuestView, "metric" | "target" | "category">,
) {
  const category = NO_SPEND.find((c) => c === quest.category);
  if (quest.metric === "NO_SPEND_WEEKEND" && category)
    return t.quests.noSpend[category];
  return fmt(t.quests.metric[quest.metric], { target: quest.target });
}

export const questTitle = (
  t: ProgressMessages,
  quest: Pick<QuestView, "metric" | "title">,
) => quest.title || t.quests.defaultTitle[quest.metric];

export const BADGE_ICONS = {
  book: BookIcon,
  dumbbell: DumbbellIcon,
  leaf: LeafIcon,
  repeat: RepeatIcon,
  food: FoodIcon,
  wallet: WalletIcon,
  plane: PlaneIcon,
  bolt: BoltIcon,
  star: StarIcon,
  smile: SmileIcon,
  spark: SparkIcon,
  list: ListIcon,
  breath: LotusIcon,
  moon: MoonIcon,
  paw: PawIcon,
  heart: CoupleIcon,
} as const;

export const badgeTone = (tone: BadgeView["tone"]): ModuleTone | "entity" =>
  tone === "accent" ? "entity" : tone;

/** Une quête porte la couleur et l'icône de son module. */
export const QUEST_LOOK: Record<
  QuestMetric,
  { tone: ModuleTone | "entity"; icon: IconComponent }
> = {
  READING_DAYS: { tone: "read", icon: BookIcon },
  WORKOUTS: { tone: "sport", icon: DumbbellIcon },
  HABIT_CHECKS: { tone: "routine", icon: RepeatIcon },
  MEALS_COOKED: { tone: "food", icon: FoodIcon },
  TASKS_DONE: { tone: "entity", icon: ListIcon },
  CHECKINS: { tone: "entity", icon: MoonIcon },
  ACTIVE_DAYS: { tone: "entity", icon: BoltIcon },
  NO_SPEND_WEEKEND: { tone: "budget", icon: WalletIcon },
  CALM_DAYS: { tone: "mental", icon: LotusIcon },
  NIGHTS: { tone: "sleep", icon: MoonIcon },
};
