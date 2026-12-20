import { router, type Href } from "expo-router";
import { useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { useFoodT } from "@/i18n/food-messages";
import { useFoodOwnT } from "@/i18n/food-own-messages";
import { TonePill } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { CardSlider, type CardSliderHandle } from "@/ui/card-slider";
import { FoodIcon, MoonIcon, SunIcon } from "@/ui/icons";
import { ToneBlock } from "@/ui/tone-block";
import { WeekThread } from "@/ui/week-thread";

import { AiWorking } from "./ai-working";
import {
  dayName,
  fmt,
  useFoodAction,
  WEEKDAYS,
  type FoodPage,
  type Meal,
  type MealStatus,
} from "./model";
import { RecipeFacts } from "./recipe-parts";
import { WishSheet } from "./sheets";

/** Les repas dans l'ordre de la semaine (midi avant soir). */
export const sortMeals = (meals: Meal[]) =>
  [...meals].sort(
    (a, b) =>
      a.day - b.day || (a.slot === b.slot ? 0 : a.slot === "LUNCH" ? -1 : 1),
  );

/** Ce soir, sinon le prochain repas de la semaine, sinon le premier. */
export function firstMeal(data: FoodPage, meals: Meal[]): number {
  const tonight = meals.findIndex((m) => m.id === data.tonight?.id);
  if (tonight >= 0) return tonight;
  return Math.max(
    0,
    data.current ? meals.findIndex((m) => m.day >= data.weekday) : 0,
  );
}

/** La semaine qui se touche, et le repas du jour choisi ; on glisse de l'un à l'autre. */
export function MealSlider({
  data,
  meals,
  index,
  onIndex,
}: {
  data: FoodPage;
  meals: Meal[];
  index: number;
  onIndex: (index: number) => void;
}) {
  const own = useFoodOwnT();
  const { colors } = useTheme();
  const slider = useRef<CardSliderHandle>(null);
  const current = meals[index];
  return (
    <View className="gap-5">
      <WeekThread
        color={colors.food}
        icon={FoodIcon}
        days={WEEKDAYS.map((day) => {
          const list = meals.filter((m) => m.day === day);
          const name = dayName(day, "long");
          return {
            key: String(day),
            letter: name.slice(0, 1),
            accessibilityLabel: list.length
              ? `${name} : ${list.map((m) => m.recipe.title).join(", ")}`
              : fmt(own.noMeal, { day: name }),
            state:
              day === current.day
                ? "picked"
                : list.length > 0 && list.every((m) => m.status === "COOKED")
                  ? "done"
                  : list.some((m) => m.status === "PLANNED")
                    ? "next"
                    : "rest",
            today: day === current.day,
          };
        })}
        onPress={(key) => {
          const next = meals.findIndex((m) => String(m.day) === key);
          if (next >= 0) slider.current?.goTo(next);
        }}
      />
      <CardSlider
        ref={slider}
        items={meals}
        keyOf={(meal) => meal.id}
        start={index}
        onIndex={onIndex}
        render={(meal) => <MealCard meal={meal} data={data} />}
      />
    </View>
  );
}

export const capital = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

function MealCard({ meal, data }: { meal: Meal; data: FoodPage }) {
  const t = useFoodT();
  const own = useFoodOwnT();
  const { colors } = useTheme();
  const [wishing, setWishing] = useState(false);
  const swap = useFoodAction("swapMeal", (wish: string | null) => [
    meal.id,
    wish,
  ]);
  const status = useFoodAction("setMealStatus", (next: MealStatus) => [
    meal.id,
    next,
  ]);
  const tonight = data.tonight?.id === meal.id ? data.tonight : null;
  const today = data.current && meal.day === data.weekday;
  const lunch = meal.slot === "LUNCH";
  const r = meal.recipe;
  const title = tonight
    ? t.tonight.label
    : `${today ? own.today : capital(dayName(meal.day, "long"))} · ${lunch ? t.week.lunch : t.week.dinner}`;

  return (
    <ToneBlock
      grow
      tone="food"
      icon={lunch ? SunIcon : MoonIcon}
      title={title}
      aside={
        meal.status !== "PLANNED" ? (
          <TonePill label={t.week.status[meal.status]} color={colors.food} />
        ) : null
      }
    >
      {swap.isPending ? (
        <AiWorking label={t.tonight.working} />
      ) : (
        <View className="flex-1 gap-4 pb-2 pt-1">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={fmt(own.open, { name: r.title })}
            onPress={() => router.push(`/food/recipe/${meal.id}` as Href)}
            className="gap-4 active:opacity-60"
          >
            <Text className="font-display text-[28px] leading-9 tracking-tight text-fg">
              {r.title}
            </Text>
            <RecipeFacts recipe={r} />
            <Text numberOfLines={3} className="text-sm leading-5 text-soft">
              {tonight && meal.status === "PLANNED"
                ? tonight.missing.length > 0
                  ? fmt(t.tonight.missing, { list: tonight.missing.join(", ") })
                  : t.tonight.ready
                : r.ingredients.map((i) => i.name).join(", ")}
            </Text>
          </Pressable>
          {swap.isError || status.isError ? (
            <ErrorNote text={swap.isError ? t.tonight.failed : own.error} />
          ) : null}
          {/* Toujours au pied de la carte, même quand la voisine est plus haute. */}
          <View className="mt-auto flex-row flex-wrap gap-1">
            {meal.status === "PLANNED" ? (
              <>
                <Button
                  label={t.tonight.other}
                  variant="secondary"
                  onPress={() => setWishing(true)}
                />
                <Button
                  label={tonight ? t.tonight.out : t.week.status.OUT}
                  variant="ghost"
                  loading={status.isPending}
                  onPress={() => status.mutate("OUT")}
                />
              </>
            ) : (
              <Button
                label={own.restore}
                variant="secondary"
                loading={status.isPending}
                onPress={() => status.mutate("PLANNED")}
              />
            )}
          </View>
        </View>
      )}
      {wishing ? (
        <WishSheet
          open
          onClose={() => setWishing(false)}
          onSubmit={(wish) => swap.mutate(wish)}
        />
      ) : null}
    </ToneBlock>
  );
}

export function ErrorNote({ text }: { text: string }) {
  return (
    <Text
      accessibilityRole="alert"
      className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger"
    >
      {text}
    </Text>
  );
}
