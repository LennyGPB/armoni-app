import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { deviceLocale } from "@/i18n";
import { HOME_KEY } from "@/home/model";
import { api } from "@/lib/api";
import { formatIcu } from "@/lib/icu";
import { rpc } from "@/lib/rpc";

/** Miroir de armoni-api/src/modules/food (types, service). */
export const AISLES = [
  "produce",
  "bakery",
  "meat",
  "fish",
  "dairy",
  "grocery",
  "frozen",
  "drinks",
  "household",
  "other",
] as const;
export type AisleKey = (typeof AISLES)[number];
export const MEAL_STATUSES = ["PLANNED", "COOKED", "OTHER", "OUT"] as const;
export type MealStatus = (typeof MEAL_STATUSES)[number];
export type Slots = "DINNER" | "LUNCH" | "BOTH";
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;

export type Ingredient = {
  name: string;
  quantity: number | null;
  unit: string | null;
  aisle: AisleKey;
};
export type Recipe = {
  title: string;
  minutes: number;
  servings: number;
  ingredients: Ingredient[];
  steps: string[];
  protein: boolean;
};
export type Meal = {
  id: string;
  day: number;
  slot: "LUNCH" | "DINNER";
  status: MealStatus;
  recipe: Recipe;
};
export type FoodSettings = {
  people: number;
  slots: Slots;
  likes: string | null;
  dislikes: string | null;
  groceryBudget: number | null;
};

export type FoodPage = {
  settings: FoodSettings;
  plan: { id: string; weekStart: string; meals: Meal[] } | null;
  current: boolean;
  weekday: number;
  tonight: (Meal & { missing: string[] }) | null;
  toBuy: number;
  favorites: number;
};
export type ShoppingItem = {
  id: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  aisle: AisleKey;
  checked: boolean;
  have: boolean;
};
/** `shared` : liste tenue à deux, avec le prénom de l'autre. */
export type ShoppingPage = {
  items: ShoppingItem[];
  shared?: { name: string | null } | null;
};
export type Favorite = { id: string; title: string; recipe: Recipe };
export type RecipePage = { meal: Meal; favorite: boolean };

export const FOOD_KEY = ["food"] as const;
const SHOPPING_KEY = [...FOOD_KEY, "shopping"] as const;

export function useFood() {
  return useQuery({
    queryKey: FOOD_KEY,
    queryFn: () => api<FoodPage>("/views/food"),
  });
}

export function useRecipe(mealId: string) {
  return useQuery({
    queryKey: [...FOOD_KEY, "recipe", mealId],
    queryFn: () => api<RecipePage>(`/views/food/recipe/${mealId}`),
  });
}

export function useShopping() {
  return useQuery({
    queryKey: SHOPPING_KEY,
    queryFn: () => api<ShoppingPage>("/views/food/shopping"),
    // À deux dans le magasin : les coches de l'autre arrivent toutes seules.
    refetchInterval: (query) => (query.state.data?.shared ? 5000 : false),
  });
}

export function useFavorites() {
  return useQuery({
    queryKey: [...FOOD_KEY, "favorites"],
    queryFn: () =>
      api<{ favorites: Favorite[]; tonightMealId: string | null }>(
        "/views/food/favorites",
      ),
  });
}

function useInvalidate() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: FOOD_KEY });
    void client.invalidateQueries({ queryKey: HOME_KEY });
    void client.invalidateQueries({ queryKey: ["cards"] });
  };
}

/** Appelle une action `food` ; lève si `{ ok: false }`. Recharge l'écran, l'accueil et les cartes. */
export function useFoodAction<V>(action: string, args: (vars: V) => unknown[]) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (vars: V) => {
      const result = await rpc<{ ok: boolean; error?: string } | null>(
        "food",
        action,
        ...args(vars),
      );
      if (result && result.ok === false)
        throw new Error(result.error ?? "invalid");
    },
    onSettled: invalidate,
  });
}

/** 3 idées pour ce soir (sans repas prévu). */
export function useTonightIdeas() {
  return useMutation({
    mutationFn: () => rpc<Recipe[]>("food", "tonightIdeasAction"),
  });
}

/** Coche optimiste d'un article (acheté / déjà à la maison). */
export function useToggleShopping() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      field,
      value,
    }: {
      id: string;
      field: "checked" | "have";
      value: boolean;
    }) => {
      const result = await rpc<{ ok: boolean }>(
        "food",
        "toggleShoppingItem",
        id,
        field,
        value,
      );
      if (!result.ok) throw new Error("invalid");
    },
    onMutate: async ({ id, field, value }) => {
      await client.cancelQueries({ queryKey: SHOPPING_KEY });
      const previous = client.getQueryData<ShoppingPage>(SHOPPING_KEY);
      if (previous)
        client.setQueryData<ShoppingPage>(SHOPPING_KEY, {
          ...previous,
          items: previous.items.map((i) =>
            i.id === id ? { ...i, [field]: value } : i,
          ),
        });
      return { previous };
    },
    onError: (_e, _v, context) => {
      if (context?.previous)
        client.setQueryData(SHOPPING_KEY, context.previous);
    },
    // Cocher ne change que la liste et la carte du module : pas de rechargement complet.
    onSettled: () => {
      void client.invalidateQueries({ queryKey: SHOPPING_KEY });
      void client.invalidateQueries({ queryKey: ["cards"] });
    },
  });
}

export const fmt = (
  template: string,
  values: Record<string, string | number> = {},
) => formatIcu(template, values, deviceLocale);

/** Jour de la semaine (1 = lundi), dans la langue de l'appareil. */
export function dayName(day: number, weekday: "short" | "long" = "short") {
  return new Intl.DateTimeFormat(deviceLocale, {
    weekday,
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2026, 0, 4 + day)));
}

/** « 1,5 kg » ; `factor` : pour plus ou moins de personnes que la recette. */
export function quantityLabel(
  i: { quantity: number | null; unit: string | null },
  factor = 1,
) {
  if (!i.quantity) return i.unit ?? "";
  const value = i.quantity * factor;
  const amount = new Intl.NumberFormat(deviceLocale, {
    maximumFractionDigits: value >= 10 ? 0 : value >= 1 ? 1 : 2,
  }).format(value);
  return `${amount}${i.unit ? ` ${i.unit}` : ""}`;
}
