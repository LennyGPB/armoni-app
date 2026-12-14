import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useT } from "@/i18n";
import { useFoodT } from "@/i18n/food-messages";
import { AiWorking } from "@/modules/food/ai-working";
import {
  dayName,
  fmt,
  MEAL_STATUSES,
  quantityLabel,
  useFoodAction,
  useRecipe,
  WEEKDAYS,
  type MealStatus,
  type Recipe,
} from "@/modules/food/model";
import { WishSheet } from "@/modules/food/sheets";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { ChipGroup } from "@/ui/chips";
import { LeafIcon, ListIcon } from "@/ui/icons";
import { Page } from "@/ui/page";
import { Skeleton, SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

function Label({ children }: { children: string }) {
  return <Text className="text-sm font-semibold text-muted">{children}</Text>;
}

/** Fiche recette : temps, ingrédients, étapes ; favori, autre idée, statut, déplacement. */
export default function RecipeScreen() {
  const t = useFoodT();
  const common = useT().common;
  const { colors } = useTheme();
  const { mealId } = useLocalSearchParams<{ mealId: string }>();
  const { data, isPending, isError, refetch, isRefetching } = useRecipe(mealId);
  const [wishing, setWishing] = useState(false);
  const favorite = useFoodAction("toggleFavorite", (recipe: Recipe) => [
    recipe,
  ]);
  const swap = useFoodAction("swapMeal", (wish: string | null) => [
    mealId,
    wish,
  ]);
  const status = useFoodAction("setMealStatus", (next: MealStatus) => [
    mealId,
    next,
  ]);
  const move = useFoodAction("moveMealAction", (day: number) => [mealId, day]);

  const meal = data?.meal;
  const r = meal?.recipe;

  return (
    <Page
      backLabel={t.recipe.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
    >
      {isPending ? (
        <>
          <Skeleton width="75%" height={36} />
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </>
      ) : isError || !meal || !r || !data ? (
        <View className="gap-3">
          <Text className="text-base text-muted">{common.error}</Text>
          <Button
            label={common.retry}
            variant="secondary"
            onPress={() => void refetch()}
          />
        </View>
      ) : (
        <Animated.View entering={FadeInDown.duration(300)} className="gap-6">
          {swap.isPending ? (
            <AiWorking label={t.tonight.working} />
          ) : (
            <Text className="font-display text-[32px] leading-10 tracking-tight text-fg">
              {r.title}
            </Text>
          )}

          <View className="flex-row gap-2">
            {[
              {
                value: fmt(t.recipe.minutes, { count: r.minutes }),
                label: t.recipe.time,
              },
              {
                value: fmt(t.recipe.servings, { count: r.servings }),
                label: t.recipe.for,
              },
            ].map((stat) => (
              <View
                key={stat.label}
                className="flex-1 gap-0.5 rounded-3xl border px-4 py-3"
                style={{ borderColor: colors.food }}
              >
                <Text className="font-display text-2xl text-fg">
                  {stat.value}
                </Text>
                <Text className="text-xs text-muted">{stat.label}</Text>
              </View>
            ))}
          </View>

          <ToneBlock tone="food" icon={LeafIcon} title={t.recipe.ingredients}>
            {r.ingredients.map((i) => (
              <View
                key={i.name}
                className="flex-row items-baseline justify-between gap-3 py-1.5"
              >
                <Text className="flex-1 text-base text-fg">{i.name}</Text>
                <Text className="text-sm text-muted">{quantityLabel(i)}</Text>
              </View>
            ))}
          </ToneBlock>

          <ToneBlock tone="food" icon={ListIcon} title={t.recipe.steps}>
            {r.steps.map((step, index) => (
              <View key={index} className="flex-row gap-4 py-2">
                <Text
                  className="w-5 font-display text-xl"
                  style={{ color: colors.food }}
                >
                  {index + 1}
                </Text>
                <Text className="flex-1 text-base leading-6 text-fg">
                  {step}
                </Text>
              </View>
            ))}
          </ToneBlock>

          <View className="gap-2">
            <Label>{t.recipe.moveLegend}</Label>
            <ChipGroup
              options={WEEKDAYS.map((d) => ({
                value: String(d),
                label: dayName(d),
              }))}
              value={[String(move.isPending ? move.variables : meal.day)]}
              onChange={(v) => {
                const day = Number(v[0]);
                if (day && day !== meal.day) move.mutate(day);
              }}
            />
          </View>

          <ChipGroup
            options={MEAL_STATUSES.map((s) => ({
              value: s,
              label: t.week.status[s],
            }))}
            value={[status.isPending ? status.variables : meal.status]}
            onChange={(v) => {
              const next = v[0] as MealStatus | undefined;
              if (next && next !== meal.status) status.mutate(next);
            }}
          />

          {swap.isError ? (
            <Text className="text-sm text-danger">{t.tonight.failed}</Text>
          ) : null}
          <View className="gap-2">
            <Button
              label={data.favorite ? t.recipe.unfavorite : t.recipe.favorite}
              variant="secondary"
              loading={favorite.isPending}
              onPress={() => favorite.mutate(r)}
            />
            <Button
              label={t.tonight.other}
              variant="ghost"
              disabled={swap.isPending}
              onPress={() => setWishing(true)}
            />
          </View>

          <WishSheet
            open={wishing}
            onClose={() => setWishing(false)}
            onSubmit={(wish) => swap.mutate(wish)}
          />
        </Animated.View>
      )}
    </Page>
  );
}
