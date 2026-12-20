import type { HomeData } from "@/home/model";
import { deviceTimeZone } from "@/i18n";
import { api, hasStoredSession } from "@/lib/api";
import { rpcOk } from "@/lib/rpc";

/** Ce que montre le widget : les choses du jour, à cocher. */
export type WidgetRow = {
  kind: "task" | "workout" | "habit";
  id: string;
  title: string;
  done: boolean;
};
export type WidgetState =
  | { status: "ready"; rows: WidgetRow[] }
  | { status: "signedOut" }
  | { status: "offline" };

/** Mêmes choses et même ordre que le programme de l'accueil ; ce qui est fait passe en bas. */
export function toRows(data: HomeData): WidgetRow[] {
  const rows: WidgetRow[] = [
    ...[...data.overdue, ...data.tasks]
      .filter((task) => task.status !== "SKIPPED")
      .map((task) => ({
        kind: "task" as const,
        id: task.id,
        title: task.title,
        done: task.status === "DONE",
      })),
    ...(data.workout
      ? [
          {
            kind: "workout" as const,
            id: data.workout.id,
            title: data.workout.title,
            done: data.workout.done,
          },
        ]
      : []),
    ...data.habits.map((habit) => ({
      kind: "habit" as const,
      id: habit.id,
      title: habit.name,
      done: habit.done,
    })),
  ];
  return sortRows(rows);
}

export const sortRows = (rows: WidgetRow[]) => [
  ...rows.filter((row) => !row.done),
  ...rows.filter((row) => row.done),
];

export async function loadDay(): Promise<WidgetState> {
  if (!(await hasStoredSession().catch(() => false)))
    return { status: "signedOut" };
  try {
    const data = await api<HomeData>(
      `/home?tz=${encodeURIComponent(deviceTimeZone)}`,
    );
    return { status: "ready", rows: toRows(data) };
  } catch {
    // Session refusée par le serveur : elle vient d'être effacée.
    return {
      status: (await hasStoredSession().catch(() => false))
        ? "offline"
        : "signedOut",
    };
  }
}

export function saveRow({ kind, id }: WidgetRow, done: boolean) {
  if (kind === "workout")
    return rpcOk("sport", "setSessionDoneAction", id, done);
  if (kind === "habit")
    return api<void>(`/habits/${id}/today`, {
      method: "POST",
      body: { done },
    });
  return api<void>(`/tasks/${id}/status`, {
    method: "POST",
    body: { status: done ? "DONE" : "TODO" },
  });
}
