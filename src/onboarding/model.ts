import { deviceLocale } from "@/i18n";
import {
  ONBOARDING_MESSAGES,
  type OnboardingMessages as WebMessages,
} from "@/i18n/onboarding-messages";
import { extend } from "@/i18n/extend";
import { LIFE_MESSAGES } from "@/i18n/life-messages";
import type { ModuleTone } from "@/theme/palette";
import {
  BookIcon,
  CoupleIcon,
  DumbbellIcon,
  FoodIcon,
  LotusIcon,
  MoonIcon,
  PawIcon,
  PlaneIcon,
  RepeatIcon,
  WalletIcon,
  type IconComponent,
} from "@/ui/icons";

/**
 * Modèle de l'onboarding côté app (affichage). L'API revalide tout
 * (armoni-api/src/modules/registry.ts, src/profile/*) : garder les deux synchronisés.
 */

export const IDENTITIES = [
  "student",
  "employee",
  "freelancer",
  "entrepreneur",
  "developer",
  "trader",
  "manager",
  "teacher",
  "healthcare",
  "craftsman",
  "civilServant",
  "intern",
  "creator",
  "creative",
  "careerChange",
  "jobSeeker",
  "athlete",
  "parent",
  "retired",
] as const;
export const ASPIRATIONS = [
  "disciplined",
  "serene",
  "fit",
  "cultured",
  "investor",
  "creative",
  "organized",
  "entrepreneur",
  "focused",
  "confident",
  "balanced",
  "financiallyFree",
  "healthier",
  "sociable",
  "leader",
  "curious",
] as const;
export const INTERESTS = [
  "spirituality",
  "finance",
  "psychology",
  "business",
  "philosophy",
  "health",
  "science",
  "history",
  "tech",
  "art",
  "fiction",
  "music",
  "sport",
  "travel",
  "cooking",
  "cinema",
  "nature",
  "gaming",
  "selfImprovement",
  "languages",
  "design",
  "photography",
  "crypto",
  "astronomy",
  "fashion",
  "parenting",
] as const;
export const CHRONOTYPES = ["early", "late"] as const;
export const DAILY_TIMES = ["lt30", "30to60", "gt60"] as const;
/** Ordre d'affichage des tons : le plus choisi d'abord. */
export const TONES = ["BUDDY", "COACH", "SAGE", "ASSISTANT"] as const;
export const POPULAR_TONE: ToneKey = "BUDDY";
export const MAX_ASPIRATIONS = 3;

export type Identity = (typeof IDENTITIES)[number];
export type ToneKey = (typeof TONES)[number];
export type Rhythm = {
  chronotype: (typeof CHRONOTYPES)[number] | null;
  dailyTime: (typeof DAILY_TIMES)[number] | null;
};

export const MODULE_KEYS = [
  "READING",
  "FOOD",
  "TRAVEL",
  "SPORT",
  "ROUTINES",
  "BUDGET",
  "MENTAL",
  "SLEEP",
  "PETS",
  "COUPLE",
] as const;
export type ModuleKey = (typeof MODULE_KEYS)[number];

export type ModuleQuestion =
  | {
      id: string;
      kind: "single";
      options: readonly string[];
      allowOther?: boolean;
    }
  | {
      id: string;
      kind: "multi";
      options: readonly string[];
      allowOther?: boolean;
      max?: number;
    }
  | { id: string; kind: "text"; maxLength: number }
  | { id: string; kind: "number"; min: number; max: number }
  | { id: string; kind: "books"; maxItems: number }
  | { id: string; kind: "goal" };

export type ModuleDefinition = {
  key: ModuleKey;
  tone: ModuleTone;
  icon: IconComponent;
  questions: readonly ModuleQuestion[];
  screens: readonly (readonly string[])[];
};

export const CURRENCIES = ["EUR", "USD", "GBP", "CHF", "CAD"] as const;

export const MODULES: Record<ModuleKey, ModuleDefinition> = {
  READING: {
    key: "READING",
    tone: "read",
    icon: BookIcon,
    questions: [
      { id: "favoriteBooks", kind: "books", maxItems: 3 },
      { id: "format", kind: "multi", options: ["paper", "ereader", "audio"] },
      { id: "pace", kind: "single", options: ["weekly", "monthly", "less"] },
    ],
    screens: [["favoriteBooks"], ["format", "pace"]],
  },
  FOOD: {
    key: "FOOD",
    tone: "food",
    icon: FoodIcon,
    questions: [
      {
        id: "diet",
        kind: "single",
        options: [
          "omnivore",
          "vegetarian",
          "vegan",
          "halal",
          "kosher",
          "noPork",
        ],
        allowOther: true,
      },
      { id: "avoid", kind: "text", maxLength: 200 },
      {
        id: "goal",
        kind: "multi",
        options: ["healthy", "bulk", "weightLoss", "cheapFast", "pleasure"],
      },
      {
        id: "cookingLevel",
        kind: "single",
        options: ["beginner", "intermediate", "advanced"],
      },
      {
        id: "maxTime",
        kind: "single",
        options: ["lt15", "15to30", "30to60", "gt60"],
      },
    ],
    screens: [["diet", "avoid"], ["goal"], ["cookingLevel", "maxTime"]],
  },
  TRAVEL: {
    key: "TRAVEL",
    tone: "trip",
    icon: PlaneIcon,
    questions: [
      {
        id: "style",
        kind: "multi",
        options: ["adventure", "relax", "culture", "nature", "city"],
      },
      {
        id: "budget",
        kind: "single",
        options: ["lt500", "500to1500", "1500to3000", "gt3000"],
      },
      {
        id: "frequency",
        kind: "single",
        options: ["rarely", "yearly", "fewPerYear", "monthly"],
      },
    ],
    screens: [["style"], ["budget", "frequency"]],
  },
  SPORT: {
    key: "SPORT",
    tone: "sport",
    icon: DumbbellIcon,
    questions: [
      {
        id: "goal",
        kind: "multi",
        options: [
          "fitness",
          "muscle",
          "weightLoss",
          "endurance",
          "flexibility",
        ],
      },
      {
        id: "level",
        kind: "single",
        options: ["beginner", "intermediate", "advanced"],
      },
      {
        id: "equipment",
        kind: "single",
        options: ["none", "dumbbells", "gym"],
      },
      { id: "sessionsPerWeek", kind: "number", min: 0, max: 14 },
    ],
    screens: [
      ["goal", "level"],
      ["equipment", "sessionsPerWeek"],
    ],
  },
  ROUTINES: {
    key: "ROUTINES",
    tone: "routine",
    icon: RepeatIcon,
    questions: [],
    screens: [],
  },
  BUDGET: {
    key: "BUDGET",
    tone: "budget",
    icon: WalletIcon,
    questions: [
      { id: "currency", kind: "single", options: CURRENCIES },
      {
        id: "watch",
        kind: "multi",
        options: [
          "groceries",
          "outings",
          "subscriptions",
          "transport",
          "shopping",
          "other",
        ],
      },
      { id: "savingsGoal", kind: "goal" },
    ],
    screens: [["currency", "watch"], ["savingsGoal"]],
  },
  MENTAL: {
    key: "MENTAL",
    tone: "mental",
    icon: LotusIcon,
    questions: [
      {
        id: "goal",
        kind: "multi",
        options: ["lessStress", "betterMood", "moreEnergy", "stepBack"],
      },
    ],
    screens: [["goal"]],
  },
  SLEEP: {
    key: "SLEEP",
    tone: "sleep",
    icon: MoonIcon,
    questions: [
      { id: "hours", kind: "number", min: 5, max: 10 },
      {
        id: "disturbs",
        kind: "multi",
        options: ["screens", "coffee", "stress", "lateMeal", "alcohol"],
      },
    ],
    screens: [["hours", "disturbs"]],
  },
  PETS: {
    key: "PETS",
    tone: "pets",
    icon: PawIcon,
    questions: [
      {
        id: "species",
        kind: "single",
        options: ["dog", "cat", "rabbit", "bird", "fish", "other"],
      },
      { id: "petName", kind: "text", maxLength: 40 },
    ],
    screens: [["species", "petName"]],
  },
  COUPLE: {
    key: "COUPLE",
    tone: "couple",
    icon: CoupleIcon,
    questions: [
      { id: "partner", kind: "text", maxLength: 40 },
      {
        id: "likes",
        kind: "multi",
        options: ["restaurant", "nature", "culture", "games", "cosy", "sport"],
      },
      {
        id: "outingBudget",
        kind: "single",
        options: ["free", "lt30", "30to80", "gt80"],
      },
    ],
    screens: [["partner", "likes"], ["outingBudget"]],
  },
};

export const MODULE_LIST = MODULE_KEYS.map((key) => MODULES[key]);
/** Les six gouttes autour de la bulle (ouverture, connexion) : pas une de plus. */
export const MODULE_RING = MODULE_LIST.slice(0, 6);

export function screenQuestions(
  key: ModuleKey,
  screen: number,
): ModuleQuestion[] {
  const ids = MODULES[key].screens[screen] ?? [];
  return MODULES[key].questions.filter((q) => ids.includes(q.id));
}

export type ModuleAnswers = Record<string, unknown>;

/** A-t-on répondu à au moins une question ? (sinon le bouton devient « Passer »). */
export function hasAnswer(
  questions: readonly ModuleQuestion[],
  answers: ModuleAnswers,
): boolean {
  return questions.some((q) => {
    const value = answers[q.id];
    if (value === undefined || value === null || value === "") return false;
    return !Array.isArray(value) || value.length > 0;
  });
}

// ─── Étapes ──────────────────────────────────────────────────

export type OnboardingStep =
  | "welcome"
  | "identity"
  | "identityDetail"
  | "aspirations"
  | "interests"
  | "rhythm"
  | "tone"
  | "modules"
  | `module:${ModuleKey}:${number}`
  | "generate"
  | "reveal";

export function buildSteps(enabled: readonly ModuleKey[]): OnboardingStep[] {
  const moduleSteps = MODULE_KEYS.filter((key) =>
    enabled.includes(key),
  ).flatMap((key) =>
    MODULES[key].screens.map((_, i): OnboardingStep => `module:${key}:${i}`),
  );
  return [
    "welcome",
    "identity",
    "identityDetail",
    "aspirations",
    "interests",
    "rhythm",
    "tone",
    "modules",
    ...moduleSteps,
    "generate",
    "reveal",
  ];
}

export function moduleOfStep(
  step: string,
): { key: ModuleKey; screen: number } | null {
  const match = /^module:([A-Z]+):(\d)$/.exec(step);
  const key = MODULE_KEYS.find((k) => k === match?.[1]);
  return key ? { key, screen: Number(match?.[2]) } : null;
}

// ─── Données échangées avec l'API ────────────────────────────

export type Book = {
  title: string;
  author: string | null;
  cover: string | null;
};
export type SavingsGoal = {
  name: string;
  amount: number | null;
  deadline: string | null;
};

export type Generated = {
  aiSummary: string;
  startTitle: string;
  suggestedHabits: string[];
};

export type OnboardingState = {
  step: OnboardingStep;
  identity: { identityTags: Identity[]; identity: string | null };
  aspirations: string[];
  interests: string[];
  rhythm: Rhythm;
  tone: ToneKey;
  modules: ModuleKey[];
  moduleAnswers: Partial<Record<ModuleKey, ModuleAnswers>>;
  generated: Generated | null;
};

// ─── Textes ──────────────────────────────────────────────────

const withLife = (locale: "fr" | "en") =>
  extend(ONBOARDING_MESSAGES[locale] as WebMessages, {
    registry: LIFE_MESSAGES[locale].registry,
  });
const TEXTS = { fr: withLife("fr"), en: withLife("en") };
export type OnboardingMessages = (typeof TEXTS)["fr"];

/** Textes de l'onboarding dans la langue de l'appareil. */
export function useOnboardingT(): OnboardingMessages {
  return TEXTS[deviceLocale];
}

/** Texte à un chemin pointé (« registry.FOOD.questions.diet.label »), ou undefined. */
export function lookup(messages: unknown, path: string): string | undefined {
  let node: unknown = messages;
  for (const part of path.split(".")) {
    if (typeof node !== "object" || node === null) return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === "string" ? node : undefined;
}

/** « Étape {current} sur {total} » → valeurs injectées. */
export function format(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    String(values[key] ?? ""),
  );
}
