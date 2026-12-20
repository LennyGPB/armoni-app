import type { NotificationTexts } from "../i18n/notifications-messages";
import { formatIcu } from "../lib/icu";

/** Réponse de GET /views/reminders (armoni-api/src/views/reminders.views.ts). */
export type ReminderDay = {
  day: string;
  tasks: number;
  habits: number;
  workout: {
    title: string;
    moment: "MORNING" | "AFTERNOON" | "EVENING" | null;
    durationMin: number;
  } | null;
  dinner: string | null;
  /** Un soin de l'animal est prévu ce jour-là. */
  care: boolean;
  /** Date importante du couple : ce jour-là, ou dans trois jours. */
  coupleDate: "today" | "soon" | null;
};
export type ReminderPage = {
  today: string;
  briefTime: string;
  checkinTime: string;
  checkinDone: boolean;
  streak: { days: number; todayActive: boolean; jokersLeft: number };
  days: ReminderDay[];
  trips: { id: string; title: string; startDate: string; toPack: number }[];
};

export const REMINDER_KINDS = [
  "morning",
  "checkin",
  "review",
  "trips",
  "workout",
  "streak",
] as const;
export type ReminderKind = (typeof REMINDER_KINDS)[number];
export type ReminderPrefs = Record<ReminderKind, boolean>;

export type PlannedReminder = {
  id: string;
  date: Date;
  title: string;
  body: string;
  /** Écran ouvert au toucher. */
  url: string;
};

/** Pas d'heure précise dans le programme de sport : une heure raisonnable par moment. */
const WORKOUT_TIME = { AFTERNOON: "14:00", EVENING: "18:00" };
/** Rien la nuit, même si une heure y est réglée. */
const NIGHT_END = "05:00";
/** Sans rouvrir l'app, les rappels s'espacent, puis s'arrêtent au bout d'une semaine. */
const MORNING_DAYS = [0, 1, 2, 4, 6];
const EVENING_DAYS = [0, 1, 2];
const MIN_STREAK = 2;

const noon = (day: string) => new Date(`${day}T12:00:00Z`);
const daysUntil = (from: string, to: string) =>
  Math.round((noon(to).getTime() - noon(from).getTime()) / 86_400_000);
const isSunday = (day: string) => noon(day).getUTCDay() === 0;

function shiftDay(day: string, count: number) {
  const date = noon(day);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

/** Heure du téléphone : 8 h reste 8 h, même en voyage. */
function at(day: string, time: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  return new Date(y, m - 1, d, h, min);
}

/** Ce qui ne doit pas s'oublier, sans rien révéler sur l'écran verrouillé. */
export function careLine(
  day: Pick<ReminderDay, "care" | "coupleDate">,
  t: NotificationTexts,
): string {
  return [day.care && t.care, day.coupleDate && t.coupleDate[day.coupleDate]]
    .filter(Boolean)
    .join(" ");
}

/** « Cardio facile ce matin, 3 habitudes, soupe ce soir. » (trois choses au plus) */
export function dayLine(
  day: Omit<ReminderDay, "day" | "care" | "coupleDate">,
  t: NotificationTexts,
  locale: string,
): string {
  const { workout } = day;
  const parts = [
    workout &&
      (workout.moment
        ? formatIcu(t.at[workout.moment], { title: workout.title }, locale)
        : workout.title),
    day.habits > 0 && formatIcu(t.habits, { count: day.habits }, locale),
    day.tasks > 0 && formatIcu(t.tasks, { count: day.tasks }, locale),
    day.dinner && formatIcu(t.at.EVENING, { title: day.dinner }, locale),
  ].filter((part) => typeof part === "string");
  if (parts.length === 1 && day.habits > 0)
    return formatIcu(t.habitsOnly, { count: day.habits }, locale);
  return parts.length > 0 ? `${parts.slice(0, 3).join(", ")}.` : "";
}

/**
 * Les notifications à programmer : deux créneaux par jour au plus, la journée et le soir.
 * Le reste (voyage, séance, semaine, série) prend la place d'un créneau, sans s'y ajouter.
 */
export function planReminders(
  page: ReminderPage,
  on: ReminderPrefs,
  t: NotificationTexts,
  locale: string,
  now = new Date(),
): PlannedReminder[] {
  const list: PlannedReminder[] = [];
  const push = (
    slot: "day" | "evening",
    day: string,
    time: string,
    content: Pick<PlannedReminder, "title" | "body" | "url">,
  ) => {
    const date = at(day, time);
    if (time < NIGHT_END || date.getTime() < now.getTime() + 60_000) return;
    list.push({ id: `${slot}-${day}`, date, ...content });
  };
  const tripOn = (day: string) => {
    const trip = on.trips
      ? page.trips.find((x) => [1, 7].includes(daysUntil(day, x.startDate)))
      : undefined;
    if (!trip) return null;
    const title =
      daysUntil(day, trip.startDate) === 1 ? t.tripTomorrow : t.tripSoon;
    return {
      title: formatIcu(title, { title: trip.title }, locale),
      body: formatIcu(t.pack, { count: trip.toPack }, locale),
      url: `/travel/${trip.id}`,
    };
  };

  page.days.forEach((day, i) => {
    const regular = MORNING_DAYS.includes(i);
    const workout = on.workout && regular ? day.workout : null;
    const trip = tripOn(day.day);
    const care = careLine(day, t);
    const line = [care, dayLine(day, t, locale)].filter(Boolean).join(" ");

    if (trip) {
      push("day", day.day, page.briefTime, {
        ...trip,
        body: [trip.body, on.morning || workout ? line : ""]
          .filter(Boolean)
          .join(" "),
      });
    } else if (workout && (workout.moment !== "MORNING" || !on.morning)) {
      const rest = on.morning
        ? [care, dayLine({ ...day, workout: null }, t, locale)]
            .filter(Boolean)
            .join(" ")
        : "";
      const time =
        workout.moment === "MORNING"
          ? page.briefTime
          : WORKOUT_TIME[workout.moment ?? "EVENING"];
      push("day", day.day, time, {
        title: formatIcu(
          t.workout,
          { title: workout.title, minutes: workout.durationMin },
          locale,
        ),
        body: [t.workoutNow, rest].filter(Boolean).join(" "),
        url: "/sport",
      });
    } else if (on.morning && (regular || care)) {
      push("day", day.day, page.briefTime, {
        title: t.morning,
        body: line || t.free,
        url: "/",
      });
    }

    // La série n'est sûre que pour aujourd'hui, et demain si elle tient encore ce soir.
    const { days, todayActive, jokersLeft } = page.streak;
    const atRisk =
      on.streak &&
      days >= MIN_STREAK &&
      (i === 0 ? !todayActive : i === 1 && (todayActive || jokersLeft > 0));
    if (on.review && isSunday(day.day)) {
      push("evening", day.day, page.checkinTime, {
        title: t.review,
        body: t.reviewBody,
        url: "/review",
      });
    } else if (
      on.checkin &&
      EVENING_DAYS.includes(i) &&
      !(i === 0 && page.checkinDone)
    ) {
      push("evening", day.day, page.checkinTime, {
        title: t.evening,
        body: atRisk ? t.streakBody : t.eveningBody,
        url: "/checkin",
      });
    } else if (atRisk) {
      push("evening", day.day, page.checkinTime, {
        title: t.streak,
        body: t.streakBody,
        url: "/",
      });
    }
  });

  // Voyages plus lointains : leur rappel part même si l'app n'est pas rouverte d'ici là.
  const last = page.days.at(-1)?.day ?? page.today;
  const later = new Set(
    page.trips.flatMap((trip) =>
      [-7, -1]
        .map((offset) => shiftDay(trip.startDate, offset))
        .filter((day) => day > last),
    ),
  );
  for (const day of later) {
    const trip = tripOn(day);
    if (trip) push("day", day, page.briefTime, trip);
  }
  return list;
}
