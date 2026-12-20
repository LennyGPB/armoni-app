import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { rpcOk } from "@/lib/rpc";
import {
  BoltIcon,
  CupIcon,
  DumbbellIcon,
  FoodIcon,
  GlassIcon,
  PhoneIcon,
  type IconComponent,
} from "@/ui/icons";

import { minutesBetween, useLifeMutation } from "../life";

/** Miroir de armoni-api/src/modules/sleep (service, actions, rhythm). */
export const FACTORS = [
  "screens",
  "coffee",
  "stress",
  "lateMeal",
  "alcohol",
] as const;
export type Factor = (typeof FACTORS)[number];

export const FACTOR_ICONS: Record<Factor | "sport", IconComponent> = {
  screens: PhoneIcon,
  coffee: CupIcon,
  stress: BoltIcon,
  lateMeal: FoodIcon,
  alcohol: GlassIcon,
  sport: DumbbellIcon,
};

export type Night = {
  day: string;
  bedTime: string | null;
  wakeTime: string | null;
  durationMin: number | null;
  quality: 1 | 2 | 3 | null;
  factors: Factor[];
  sport: boolean;
};

export type SleepPage = {
  today: string;
  last: Night | null;
  /** Les nuits notées des 14 derniers jours. */
  nights: Night[];
  averageMin: number | null;
  goalMin: number;
  disturbs: string[];
  rhythm: { bedTime: string; wakeTime: string; durationMin: number } | null;
  nightsCount: number;
  trends: {
    factor: Factor | "sport";
    nights: number;
    minutes: number | null;
    quality: number | null;
    effect: "better" | "worse";
  }[];
  align: boolean;
  briefTime: string;
  checkinTime: string;
};

/** Nuits à noter avant de connaître le rythme. */
export const RHYTHM_NIGHTS = 5;

const KEY = ["sleep"] as const;

export const useSleep = () =>
  useQuery({ queryKey: KEY, queryFn: () => api<SleepPage>("/views/sleep") });

export type NightEntry = {
  day: string;
  bedTime: string;
  wakeTime: string;
  quality: 1 | 2 | 3 | null;
  factors: Factor[];
};

export const useSaveNight = () =>
  useLifeMutation<SleepPage, NightEntry>(
    KEY,
    (entry) => rpcOk("sleep", "saveNightAction", entry),
    (page, entry) => {
      const night: Night = {
        ...entry,
        durationMin: minutesBetween(entry.bedTime, entry.wakeTime),
        sport: false,
      };
      return {
        ...page,
        last: entry.day === page.today ? night : page.last,
        nights: [...page.nights.filter((n) => n.day !== entry.day), night],
      };
    },
    { brief: true },
  );

export const useDeleteNight = () =>
  useLifeMutation<SleepPage, string>(
    KEY,
    (day) => rpcOk("sleep", "deleteNightAction", day),
    (page, day) => ({
      ...page,
      last: page.last?.day === day ? null : page.last,
      nights: page.nights.filter((n) => n.day !== day),
    }),
  );

export const useSetAlign = () =>
  useLifeMutation<SleepPage, boolean>(
    KEY,
    (align) => rpcOk("sleep", "setAlignAction", align),
    (page, align) => ({ ...page, align }),
    { brief: true },
  );
