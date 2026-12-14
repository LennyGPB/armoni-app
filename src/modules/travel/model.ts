import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { deviceLocale } from "@/i18n";
import { HOME_KEY } from "@/home/model";
import { api } from "@/lib/api";
import { formatIcu } from "@/lib/icu";

/** Miroir de armoni-api/src/modules/travel (types, service, views). */
export type TripPhase = "IDEA" | "UPCOMING" | "ONGOING" | "DONE";
export const BOOKING_KINDS = [
  "FLIGHT",
  "LODGING",
  "ACTIVITY",
  "TRANSPORT",
  "OTHER",
] as const;
export type BookingKind = (typeof BOOKING_KINDS)[number];
export const PACKING_CATEGORIES = [
  "clothes",
  "toiletries",
  "tech",
  "health",
  "documents",
  "gear",
  "other",
] as const;

export type CheckItem = {
  id: string;
  label: string;
  category: (typeof PACKING_CATEGORIES)[number];
  checked: boolean;
};
export type ItineraryDay = {
  day: number;
  title: string;
  off: boolean;
  activities: { time: string | null; title: string; description: string }[];
};

export type TripView = {
  id: string;
  title: string;
  destination: string;
  phase: TripPhase;
  period: string | null;
  startDate: string | null;
  endDate: string | null;
  notes: string | null;
  estimateMinor: number | null;
  budgetMinor: number | null;
  savingsGoalId: string | null;
  itinerary: ItineraryDay[];
  packing: CheckItem[];
  papers: CheckItem[];
  bookId: string | null;
  journal: string | null;
  liked: string | null;
  bookings: {
    id: string;
    kind: string;
    title: string;
    date: string | null;
    time: string | null;
    reference: string | null;
  }[];
  moments: { id: string; date: string; text: string }[];
  spentMinor: number;
  preparation: number;
};

export type TripSummary = Pick<
  TripView,
  "id" | "title" | "phase" | "period" | "startDate" | "endDate" | "preparation"
>;

export type TravelPage = {
  today: string;
  currency: string;
  count: number;
  next: TripSummary | null;
  ideas: TripSummary[];
  past: TripSummary[];
};

export type TripPage = {
  today: string;
  currency: string;
  todayIndex: number | null;
  trip: TripView;
  book: { id: string; title: string; author: string | null } | null;
};

export type DestinationIdea = {
  destination: string;
  country: string;
  reason: string;
  bestPeriod: string;
  budgetMin: number;
  budgetMax: number;
  highlights: string[];
};

export const TRAVEL_KEY = ["travel"] as const;

export function useTravel() {
  return useQuery({
    queryKey: TRAVEL_KEY,
    queryFn: () => api<TravelPage>("/views/travel"),
  });
}

export function useTravelCurrency() {
  return useQuery({
    queryKey: [...TRAVEL_KEY, "new"],
    queryFn: () => api<{ currency: string }>("/views/travel/new"),
  });
}

export function useTrip(id: string) {
  return useQuery({
    queryKey: [...TRAVEL_KEY, id],
    queryFn: () => api<TripPage>(`/views/travel/${id}`),
  });
}

/** Après une écriture : la liste, le voyage, les cartes et l'accueil se rechargent. */
export function useTravelMutation<V, R = unknown>(
  request: (vars: V) => Promise<R>,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSettled: () => {
      void client.invalidateQueries({ queryKey: TRAVEL_KEY });
      void client.invalidateQueries({ queryKey: HOME_KEY });
      void client.invalidateQueries({ queryKey: ["cards"] });
    },
  });
}

export const fmt = (
  template: string,
  values: Record<string, string | number> = {},
) => formatIcu(template, values, deviceLocale);

/** Date locale (AAAA-MM-JJ) → « lun. 3 mars » (options au choix). */
export function formatDay(
  day: string,
  options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    day: "numeric",
    month: "short",
  },
): string {
  return new Intl.DateTimeFormat(deviceLocale, {
    ...options,
    timeZone: "UTC",
  }).format(new Date(`${day}T12:00:00Z`));
}

/** Jours avant le départ (0 le jour même). */
export function daysUntil(start: string, today: string): number {
  return Math.round(
    (Date.parse(`${start}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) /
      86_400_000,
  );
}

/** Date du n-ième jour du voyage. */
export function dayDate(start: string, day: number): string {
  const d = new Date(`${start}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + day - 1);
  return d.toISOString().slice(0, 10);
}

export const isDay = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(`${value}T12:00:00Z`));

/** Saisie d'un montant : chiffres et un séparateur décimal. */
export const cleanAmount = (value: string) =>
  value.replace(/[^\d.,]/g, "").replace(",", ".");
