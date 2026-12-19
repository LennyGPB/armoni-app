import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated, { FadeIn, FadeInRight } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useT } from "@/i18n";
import { useFoodT } from "@/i18n/food-messages";
import { useFoodOwnT } from "@/i18n/food-own-messages";
import { ErrorNote } from "@/modules/food/meal-slider";
import {
  fmt,
  quantityLabel,
  useFoodAction,
  useRecipe,
  type Recipe,
} from "@/modules/food/model";
import { stepIngredients, stepMinutes } from "@/modules/food/recipe-parts";
import { LiquidTube } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { Backdrop } from "@/ui/backdrop";
import { bottomSpace } from "@/ui/bottom-space";
import { Button } from "@/ui/button";
import { Hero } from "@/ui/hero";
import { ArrowLeftIcon, CloseIcon, FoodIcon, TimerIcon } from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";
import { SkeletonCard } from "@/ui/skeleton";

/** Mode cuisine : une étape en grand, ses ingrédients, un minuteur quand elle en demande un. */
export default function CookScreen() {
  const common = useT().common;
  const { mealId, people } = useLocalSearchParams<{
    mealId: string;
    people?: string;
  }>();
  const { data, isPending } = useRecipe(mealId);
  const recipe = data?.meal.recipe;
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-1 bg-bg"
      style={{
        paddingTop: insets.top + 12,
        paddingBottom: bottomSpace(insets.bottom),
      }}
    >
      <Backdrop />
      {recipe ? (
        <Steps
          mealId={mealId}
          recipe={recipe}
          factor={(Number(people) || recipe.servings) / recipe.servings}
        />
      ) : (
        <View className="gap-4 px-5">
          {isPending ? (
            <SkeletonCard lines={4} />
          ) : (
            <>
              <Text className="text-base text-muted">{common.error}</Text>
              <Button
                label={common.retry}
                variant="secondary"
                onPress={() => router.back()}
              />
            </>
          )}
        </View>
      )}
    </View>
  );
}

const clockNow = () => Date.now();
const pad = (n: number) => String(n).padStart(2, "0");

function Steps({
  mealId,
  recipe,
  factor,
}: {
  mealId: string;
  recipe: Recipe;
  /** Quantités : personnes choisies / personnes de la recette. */
  factor: number;
}) {
  const food = useFoodT();
  const t = food.cook;
  const own = useFoodOwnT();
  const { colors } = useTheme();
  const [index, setIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const cooked = useFoodAction("setMealStatus", (_: void) => [
    mealId,
    "COOKED",
  ]);
  const total = recipe.steps.length;
  const step = recipe.steps[index];
  const last = index === total - 1;
  const minutes = stepMinutes(step);
  const used = stepIngredients(step, recipe.ingredients);

  if (finished)
    return (
      <View className="flex-1 px-5">
        <View className="flex-1 justify-center">
          <Hero tone="food" icon={FoodIcon} title={t.doneTitle} />
        </View>
        <LiquidButton
          label={food.recipe.back}
          onPress={() => router.dismissTo("/food" as Href)}
        />
      </View>
    );

  return (
    <View className="flex-1 gap-6 px-5">
      <View className="flex-row items-center gap-4">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.close}
          hitSlop={10}
          onPress={() => router.back()}
          className="size-11 items-center justify-center rounded-full border border-fg/8 bg-surface active:opacity-60"
        >
          <CloseIcon size={18} color={colors.fg} />
        </Pressable>
        <View className="flex-1">
          <LiquidTube
            percent={((index + 1) / total) * 100}
            color={colors.food}
            label={fmt(t.step, { current: index + 1, total })}
          />
        </View>
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <Animated.View
          key={index}
          entering={FadeInRight.duration(250)}
          className="gap-6 pt-4"
        >
          <Text className="text-sm font-semibold text-food">
            {fmt(t.step, { current: index + 1, total })}
          </Text>
          <Text
            className="font-display text-fg"
            style={{ fontSize: 30, lineHeight: 41, letterSpacing: -0.5 }}
          >
            {step}
          </Text>
          {used.length > 0 ? (
            <View className="flex-row flex-wrap gap-2">
              {used.map((i) => (
                <View
                  key={i.name}
                  className="flex-row items-baseline gap-2 rounded-full bg-food/10 px-4 py-2"
                >
                  <Text className="text-base text-fg">{i.name}</Text>
                  {quantityLabel(i, factor) ? (
                    <Text className="font-display text-base text-food">
                      {quantityLabel(i, factor)}
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
          ) : null}
        </Animated.View>
      </ScrollView>

      {/* Garde son compte à rebours quand on passe à l'étape suivante. */}
      <Timer minutes={minutes} />
      {cooked.isError ? <ErrorNote text={own.error} /> : null}
      <View className="flex-row items-center gap-3">
        {index > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.previous}
            onPress={() => setIndex(index - 1)}
            className="size-14 items-center justify-center rounded-full border border-fg/8 bg-surface active:opacity-60"
          >
            <ArrowLeftIcon size={20} color={colors.fg} />
          </Pressable>
        ) : null}
        <View className="flex-1">
          <LiquidButton
            label={last ? t.done : own.next}
            loading={cooked.isPending}
            onPress={() => {
              if (!last) return setIndex(index + 1);
              cooked.mutate(undefined, {
                onSuccess: () => {
                  void Haptics.notificationAsync(
                    Haptics.NotificationFeedbackType.Success,
                  );
                  setFinished(true);
                },
              });
            }}
          />
        </View>
      </View>
    </View>
  );
}

/** Propose la durée de l'étape ; une fois lancé, il reste affiché jusqu'au bout. */
function Timer({ minutes }: { minutes: number | null }) {
  const own = useFoodOwnT();
  const { colors } = useTheme();
  const [run, setRun] = useState<{ until: number; total: number } | null>(null);
  const [now, setNow] = useState(clockNow);
  const left = run ? Math.max(0, Math.ceil((run.until - now) / 1000)) : 0;
  const ringing = run !== null && left === 0;

  useEffect(() => {
    if (!run) return;
    const timer = setInterval(() => {
      const current = clockNow();
      setNow(current);
      if (current >= run.until) {
        clearInterval(timer);
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }
    }, 250);
    return () => clearInterval(timer);
  }, [run]);

  if (run)
    return (
      <Animated.View
        entering={FadeIn.duration(200)}
        className="gap-4 rounded-4xl border border-fg/12 bg-surface px-5 py-4"
      >
        <View className="flex-row items-center justify-between">
          <Text
            accessibilityLiveRegion={ringing ? "assertive" : "none"}
            className="font-display text-3xl text-fg"
          >
            {ringing
              ? own.timerDone
              : `${Math.floor(left / 60)}:${pad(left % 60)}`}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={own.timerStop}
            hitSlop={10}
            onPress={() => setRun(null)}
            className="size-9 items-center justify-center rounded-full bg-fg/6"
          >
            <CloseIcon size={16} color={colors.muted} />
          </Pressable>
        </View>
        <LiquidTube
          percent={100 - (left / run.total) * 100}
          color={colors.food}
          label={fmt(own.timer, { count: run.total / 60 })}
        />
      </Animated.View>
    );
  if (!minutes) return null;
  return (
    <Button
      label={fmt(own.timer, { count: minutes })}
      variant="secondary"
      icon={<TimerIcon size={18} color={colors.fg} />}
      onPress={() => {
        const time = clockNow();
        setNow(time);
        setRun({ until: time + minutes * 60_000, total: minutes * 60 });
      }}
    />
  );
}
