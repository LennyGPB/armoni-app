import { deviceLocale } from "@/i18n";
import { DUMP_TEXTS, type DumpMessages } from "@/i18n/dump-messages";
import { formatIcu } from "@/lib/icu";
import type { ModuleKey } from "@/onboarding/model";

/**
 * Dump : types renvoyés par l'API (../armoni-api/src/dump) et description des champs modifiables
 * (miroir de fluid-web/src/components/dump/action-card.tsx). La validation reste côté serveur.
 */

export const MAX_INPUT_LENGTH = 2000;

export type ToolName = keyof DumpMessages["tools"];

/** Action proposée : `args` libres côté app, revalidés par le serveur (`POST /dump/check`). */
export type DumpAction = {
  id: string;
  tool: ToolName;
  summary: string;
  module: ModuleKey | null;
  args: Record<string, unknown>;
};

export type ModuleSuggestion = { module: ModuleKey; excerpt: string };

export type CreateDumpResult = {
  dumpId: string;
  actions: DumpAction[];
  dropped: number;
  moduleSuggestions: ModuleSuggestion[];
};

export type CheckResult =
  { ok: true; action: DumpAction } | { ok: false; fields: string[] };

export function useDumpT(): DumpMessages {
  return DUMP_TEXTS[deviceLocale] as DumpMessages;
}

/** Texte ICU (pluriels, choix) dans la langue de l'appareil. */
export function icu(
  template: string,
  values: Record<string, string | number> = {},
): string {
  return formatIcu(template, values, deviceLocale);
}

// ─── Champs modifiables ──────────────────────────────────────

export type FieldKey = keyof DumpMessages["fields"];

/** Listes de choix : les valeurs sont les clés des libellés (même ordre que fluid-web). */
export type OptionSet =
  | "priorities"
  | "categories"
  | "meals"
  | "readingEvents"
  | "noteKinds"
  | "listStatuses"
  | "habitFrequencies"
  | "habitMoments"
  | "sportGoals"
  | "sportEquipment"
  | "expenseKinds"
  | "foodDiets"
  | "bookingKinds"
  | "moods"
  | "moodTags"
  | "qualities"
  | "sleepFactors"
  | "careKinds"
  | "wishKinds"
  | "dateKinds";

export type FieldDef = {
  key: string;
  kind:
    | "text"
    | "textarea"
    | "number"
    | "date"
    | "time"
    | "select"
    /** Choix dont la valeur est un nombre (humeur de 1 à 5). */
    | "scale"
    /** Plusieurs choix (liste, peut être vide). */
    | "multi"
    | "tags"
    | "habit";
  /** Libellé, si différent de la clé. */
  labelKey?: FieldKey;
  /** Peut être vidé (→ null). */
  nullable?: boolean;
  options?: OptionSet;
};

export const FIELDS: Record<
  Exclude<ToolName, "suggestProfileUpdate">,
  FieldDef[]
> = {
  createTask: [
    { key: "title", kind: "text" },
    { key: "date", kind: "date", nullable: true },
    { key: "time", kind: "time", nullable: true },
    { key: "priority", kind: "select", options: "priorities", nullable: true },
  ],
  createNote: [
    { key: "content", kind: "textarea" },
    { key: "tags", kind: "tags" },
  ],
  logExpense: [
    { key: "amount", kind: "number" },
    { key: "label", kind: "text" },
    { key: "category", kind: "select", options: "categories" },
    { key: "kind", kind: "select", options: "expenseKinds" },
    { key: "date", kind: "date" },
    { key: "currency", kind: "text" },
  ],
  addSavings: [
    { key: "amount", kind: "number" },
    { key: "goal", kind: "text", labelKey: "savingsGoal" },
    { key: "date", kind: "date" },
    { key: "currency", kind: "text" },
  ],
  updateFoodProfile: [
    { key: "diet", kind: "select", options: "foodDiets", nullable: true },
    { key: "avoid", kind: "text", nullable: true },
    { key: "dislike", kind: "text", nullable: true },
  ],
  // Ingrédients et étapes se lisent dans la feuille (`edit-sheet.tsx`).
  saveRecipe: [{ key: "title", kind: "text" }],
  addShoppingItem: [
    { key: "name", kind: "text" },
    { key: "quantity", kind: "text", nullable: true },
  ],
  logReading: [
    { key: "book", kind: "text" },
    { key: "event", kind: "select", options: "readingEvents" },
    { key: "pages", kind: "number", nullable: true },
    { key: "page", kind: "number", nullable: true },
    { key: "percent", kind: "number", nullable: true },
    { key: "date", kind: "date" },
    { key: "note", kind: "textarea", nullable: true },
  ],
  saveBookNote: [
    { key: "book", kind: "text" },
    { key: "kind", kind: "select", options: "noteKinds" },
    { key: "page", kind: "number", nullable: true },
    { key: "content", kind: "textarea" },
  ],
  addBookToList: [
    { key: "book", kind: "text" },
    { key: "author", kind: "text", nullable: true },
    { key: "status", kind: "select", options: "listStatuses" },
  ],
  logWorkout: [
    { key: "activity", kind: "text" },
    { key: "durationMin", kind: "number", nullable: true },
    { key: "distanceKm", kind: "number", nullable: true },
    { key: "exercise", kind: "text", nullable: true },
    { key: "sets", kind: "number", nullable: true },
    { key: "reps", kind: "number", nullable: true },
    { key: "weightKg", kind: "number", nullable: true },
    { key: "date", kind: "date" },
    { key: "details", kind: "text", nullable: true },
  ],
  updateSportProfile: [
    { key: "goal", kind: "select", options: "sportGoals", nullable: true },
    {
      key: "equipment",
      kind: "select",
      options: "sportEquipment",
      nullable: true,
    },
    { key: "sessionsPerWeek", kind: "number", nullable: true },
  ],
  logMeal: [
    { key: "description", kind: "text" },
    { key: "meal", kind: "select", options: "meals", nullable: true },
    { key: "date", kind: "date" },
  ],
  checkHabit: [
    { key: "habit", kind: "habit" },
    { key: "date", kind: "date" },
  ],
  createHabit: [
    { key: "name", kind: "text", labelKey: "habitName" },
    { key: "frequency", kind: "select", options: "habitFrequencies" },
    { key: "timesPerWeek", kind: "number", nullable: true },
    { key: "moment", kind: "select", options: "habitMoments", nullable: true },
    { key: "minutes", kind: "number", nullable: true },
  ],
  addBooking: [
    { key: "title", kind: "text" },
    { key: "kind", kind: "select", options: "bookingKinds" },
    { key: "date", kind: "date", nullable: true },
    { key: "time", kind: "time", nullable: true },
    { key: "destination", kind: "text", nullable: true },
    { key: "reference", kind: "text", nullable: true },
  ],
  addTripMoment: [
    { key: "text", kind: "textarea" },
    { key: "date", kind: "date" },
  ],
  saveTripIdea: [
    { key: "destination", kind: "text" },
    { key: "period", kind: "text", nullable: true },
    { key: "notes", kind: "textarea", nullable: true },
  ],
  logMood: [
    { key: "mood", kind: "scale", options: "moods" },
    {
      key: "tags",
      kind: "multi",
      options: "moodTags",
      labelKey: "moodTags",
    },
    { key: "note", kind: "textarea", nullable: true },
  ],
  addGratitude: [{ key: "text", kind: "textarea", labelKey: "gratitude" }],
  logSleep: [
    { key: "bedTime", kind: "time", nullable: true },
    { key: "wakeTime", kind: "time", nullable: true },
    { key: "quality", kind: "scale", options: "qualities", nullable: true },
    { key: "factors", kind: "multi", options: "sleepFactors" },
    { key: "date", kind: "date" },
  ],
  addPetCare: [
    { key: "pet", kind: "text" },
    { key: "kind", kind: "select", options: "careKinds" },
    { key: "title", kind: "text", nullable: true, labelKey: "detail" },
    { key: "date", kind: "date" },
    { key: "time", kind: "time", nullable: true },
    { key: "repeatMonths", kind: "number", nullable: true },
  ],
  logPetWeight: [
    { key: "pet", kind: "text" },
    { key: "kg", kind: "number" },
  ],
  saveCoupleWish: [
    { key: "text", kind: "text", labelKey: "wish" },
    { key: "kind", kind: "select", options: "wishKinds" },
    { key: "detail", kind: "text", nullable: true },
    { key: "plannedOn", kind: "date", nullable: true },
  ],
  addImportantDate: [
    { key: "title", kind: "text" },
    { key: "kind", kind: "select", options: "dateKinds" },
    { key: "date", kind: "date" },
  ],
};

export function toInputValue(value: unknown, kind: FieldDef["kind"]): string {
  if (value === null || value === undefined) return "";
  if (kind === "tags" && Array.isArray(value)) return value.join(", ");
  return String(value);
}

export function fromInputValue(raw: string, field: FieldDef): unknown {
  const value = raw.trim();
  switch (field.kind) {
    case "number":
      return value === "" ? null : Number(value.replace(",", "."));
    case "tags":
      return value
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);
    case "text":
    case "textarea":
      return value === "" && field.nullable ? null : raw;
    default:
      return value === "" ? null : value;
  }
}

// ─── Dates locales (YYYY-MM-DD) ──────────────────────────────

export function todayLocal(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function shiftLocalDay(day: string, days: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days, 12));
  return date.toISOString().slice(0, 10);
}

export function formatLocalDay(day: string): string {
  return new Intl.DateTimeFormat(deviceLocale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
}
