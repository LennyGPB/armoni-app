import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { HOME_KEY } from "@/home/model";
import { deviceLocale } from "@/i18n";
import { api } from "@/lib/api";
import { formatIcu } from "@/lib/icu";

/** Miroir de armoni-api/src/modules/budget (types, service). Montants en centimes. */
export const BUDGET_CATEGORIES = [
  "groceries",
  "food",
  "leisure",
  "transport",
  "housing",
  "subscriptions",
  "shopping",
  "health",
  "travel",
  "gifts",
  "other",
] as const;
export type BudgetCategory = (typeof BUDGET_CATEGORIES)[number];
export const BUDGET_PERIODS = ["WEEK", "MONTH"] as const;
export type BudgetPeriod = (typeof BUDGET_PERIODS)[number];
export type ExpenseKind = "EXPENSE" | "REFUND";

export type ExpenseView = {
  id: string;
  date: string;
  kind: ExpenseKind;
  mainMinor: number;
  amountMinor: number;
  currency: string;
  category: BudgetCategory;
  label: string;
  source: "DUMP" | "MANUAL" | "SUBSCRIPTION";
};

export type EnvelopeView = {
  id: string;
  period: BudgetPeriod;
  category: BudgetCategory | null;
  status: {
    spent: number;
    amount: number;
    ratio: number;
    level: "ok" | "warning" | "over";
    left: number;
  };
};

export type GoalView = {
  id: string;
  name: string;
  deadline: string | null;
  tripId: string | null;
  progress: {
    saved: number;
    target: number;
    ratio: number;
    left: number;
    monthsLeft: number | null;
    perMonth: number | null;
  };
};

export type SubscriptionView = {
  id: string;
  name: string;
  amountMinor: number;
  currency: string;
  dayOfMonth: number;
  category: BudgetCategory;
  today: boolean;
};

export type BudgetPage = {
  today: string;
  mainCurrency: string;
  period: BudgetPeriod;
  range: { from: string; to: string };
  totals: {
    total: number;
    byCategory: { category: BudgetCategory; total: number; share: number }[];
  };
  previousTotal: number;
  change: number | null;
  envelope: EnvelopeView | null;
  categoryEnvelopes: EnvelopeView[];
  suggestions: {
    period: BudgetPeriod;
    category: BudgetCategory | null;
    amount: number;
  }[];
  expenses: ExpenseView[];
  goals: GoalView[];
  subscriptions: SubscriptionView[];
  subscriptionsMonthly: number;
  recurring: {
    key: string;
    label: string;
    amount: number;
    dayOfMonth: number;
    months: number;
  }[];
};

export type MonthSummary = {
  month: string;
  currency: string;
  text: string | null;
  total: number;
  previousTotal: number;
  changePercent: number | null;
  expenseCount: number;
  biggest: { label: string; amount: number } | null;
  categories: { name: string; amount: number; sharePercent: number }[];
};

export type CategoryPage = {
  today: string;
  category: BudgetCategory;
  currency: string;
  total: number;
  expenses: ExpenseView[];
};

export const BUDGET_KEY = ["budget"] as const;

export function useBudget(period: BudgetPeriod) {
  return useQuery({
    queryKey: [...BUDGET_KEY, period],
    placeholderData: keepPreviousData,
    queryFn: () =>
      api<BudgetPage>(
        `/views/budget${period === "MONTH" ? "?period=month" : ""}`,
      ),
  });
}

export function useMonthSummary(month: string) {
  return useQuery({
    queryKey: [...BUDGET_KEY, "month", month],
    queryFn: () => api<MonthSummary>(`/views/budget/month/${month}`),
  });
}

export function useBudgetCategory(category: string) {
  return useQuery({
    queryKey: [...BUDGET_KEY, "category", category],
    queryFn: () => api<CategoryPage>(`/views/budget/category/${category}`),
  });
}

/** Après une écriture : le budget, les cartes et l'accueil se rechargent. */
export function useBudgetMutation<V>(request: (vars: V) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSettled: () => {
      void client.invalidateQueries({ queryKey: BUDGET_KEY });
      void client.invalidateQueries({ queryKey: HOME_KEY });
      void client.invalidateQueries({ queryKey: ["cards"] });
    },
  });
}

export const fmt = (
  template: string,
  values: Record<string, string | number> = {},
) => formatIcu(template, values, deviceLocale);

export { money } from "@/modules/cards";

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

const utc = (day: string) => new Date(`${day}T12:00:00Z`);

/** « Lundi 14 décembre ». */
export function dayLabel(day: string): string {
  return capitalize(
    new Intl.DateTimeFormat(deviceLocale, {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    }).format(utc(day)),
  );
}

/** « lun. 14 ». */
export function shortDay(day: string): string {
  return new Intl.DateTimeFormat(deviceLocale, {
    weekday: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(utc(day));
}

/** « décembre 2026 ». */
export function monthLabel(dayOrMonth: string): string {
  return new Intl.DateTimeFormat(deviceLocale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(utc(`${dayOrMonth.slice(0, 7)}-15`));
}

export function shiftDay(day: string, delta: number): string {
  const d = utc(day);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/** Dernier jour du mois, `months` mois après celui de `day`. */
export function monthEnd(day: string, months: number): string {
  const d = utc(`${day.slice(0, 7)}-01`);
  d.setUTCMonth(d.getUTCMonth() + months + 1, 0);
  return d.toISOString().slice(0, 10);
}

/** Saisie d'un montant : chiffres et un séparateur décimal (virgule acceptée). */
export const cleanAmount = (text: string) =>
  text.replace(/[^\d.,]/g, "").replace(",", ".");

export const minorToInput = (minor: number) => String(minor / 100);

// ─── Budget du mois (abonnements, achats prévus, revenus) ────

export type PlanSubscription = {
  id: string;
  name: string;
  amountMinor: number;
  currency: string;
  dayOfMonth: number;
  category: BudgetCategory;
  paid: boolean;
  /** Prélevé (jour passé) : ne peut plus être décoché. */
  locked: boolean;
};
export type PlanIncome = {
  id: string;
  label: string;
  amountMinor: number;
  dayOfMonth: number;
  recurring: boolean;
  received: boolean;
};
export type PlanPurchase = {
  id: string;
  label: string;
  amountMinor: number;
  checked: boolean;
};
export type BudgetPlan = {
  today: string;
  month: string;
  currency: string;
  subscriptions: PlanSubscription[];
  incomes: PlanIncome[];
  purchases: PlanPurchase[];
  expenses: ExpenseView[];
  totals: {
    subsTotal: number;
    subsPaid: number;
    subsLeft: number;
    incomeTotal: number;
    incomeReceived: number;
    purchasesChecked: number;
    spent: number;
    /** Solde prévu en fin de mois. */
    forecast: number;
    /** Disponible maintenant. */
    available: number;
  };
};

export function useBudgetPlan() {
  return useQuery({
    queryKey: [...BUDGET_KEY, "plan"],
    queryFn: () => api<BudgetPlan>("/views/budget/plan"),
  });
}
