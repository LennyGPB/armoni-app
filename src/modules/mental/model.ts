import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { rpcOk } from "@/lib/rpc";

import { useLifeMutation } from "../life";

/** Miroir de armoni-api/src/modules/mental (service, actions). */
export type Mood = 1 | 2 | 3 | 4 | 5;
export const MOODS: readonly Mood[] = [1, 2, 3, 4, 5];

export type MentalDay = { day: string; mood: Mood | null; load: number };
export type MentalPage = {
  today: string;
  mood: Mood | null;
  tags: string[];
  note: string | null;
  gratitudes: { id: string; text: string }[];
  memory: { text: string; day: string } | null;
  breathedToday: boolean;
  breathsThisWeek: number;
  load: number;
  busy: boolean;
  days: MentalDay[];
  insight: { busy: number; light: number } | null;
  support: boolean;
};

const KEY = ["mental"] as const;

export const useMental = () =>
  useQuery({
    queryKey: KEY,
    queryFn: () => api<MentalPage>("/views/mental"),
  });

type MoodEntry = { mood: Mood; tags: string[]; note: string | null };

export const useSaveMood = () =>
  useLifeMutation<MentalPage, MoodEntry>(
    KEY,
    (entry) => rpcOk("mental", "saveMoodAction", entry),
    (page, entry) => ({
      ...page,
      ...entry,
      days: page.days.map((d) =>
        d.day === page.today ? { ...d, mood: entry.mood } : d,
      ),
    }),
  );

export const useAddGratitude = () =>
  useLifeMutation<MentalPage, string>(
    KEY,
    (text) => rpcOk("mental", "addGratitudeAction", text),
    (page, text) => ({
      ...page,
      gratitudes: [...page.gratitudes, { id: `new-${text}`, text }],
    }),
  );

export const useDeleteGratitude = () =>
  useLifeMutation<MentalPage, string>(
    KEY,
    (id) => rpcOk("mental", "deleteGratitudeAction", id),
    (page, id) => ({
      ...page,
      gratitudes: page.gratitudes.filter((g) => g.id !== id),
    }),
  );

export const useLogBreath = () =>
  useLifeMutation<MentalPage, number>(
    KEY,
    (seconds) => rpcOk("mental", "logBreathAction", seconds),
    (page) => ({ ...page, breathedToday: true }),
  );
