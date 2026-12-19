import { router, useLocalSearchParams, type Href } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useT } from "@/i18n";
import { useFoodT } from "@/i18n/food-messages";
import { useFoodOwnT } from "@/i18n/food-own-messages";
import { capital, ErrorNote } from "@/modules/food/meal-slider";
import { dayName, useFoodAction, useRecipe } from "@/modules/food/model";
import {
  FavoriteButton,
  RecipeBlocks,
  RecipeFacts,
} from "@/modules/food/recipe-parts";
import { PlaceSheet, WishSheet } from "@/modules/food/sheets";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { Hero } from "@/ui/hero";
import { ArrowRightIcon, FoodIcon } from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";
import { Page } from "@/ui/page";
import { Skeleton, SkeletonCard } from "@/ui/skeleton";
import { ThreadList } from "@/ui/thread-list";

/** Fiche recette : ingrédients à la bonne quantité, étapes, puis « Cuisiner » pas à pas. */
export default function RecipeScreen() {
  const t = useFoodT();
  const own = useFoodOwnT();
  const common = useT().common;
  const { colors } = useTheme();
  const { mealId } = useLocalSearchParams<{ mealId: string }>();
  const { data, isPending, isError, refetch, isRefetching } = useRecipe(mealId);
  const [sheet, setSheet] = useState<"wish" | "place" | null>(null);
  const close = () => setSheet(null);
  /** Nombre de personnes choisi ici ; null : celui de la recette. */
  const [people, setPeople] = useState<number | null>(null);
  const swap = useFoodAction("swapMeal", (wish: string | null) => [
    mealId,
    wish,
  ]);

  const meal = data?.meal;
  const r = meal?.recipe;
  const count = people ?? r?.servings ?? 1;

  const rows = meal
    ? [
        {
          title: t.tonight.other,
          hint: own.otherHint,
          onPress: () => setSheet("wish"),
        },
        {
          title: own.placeRow,
          hint: `${capital(dayName(meal.day, "long"))} · ${t.week.status[meal.status]}`,
          onPress: () => setSheet("place"),
        },
      ]
    : [];

  return (
    <Page
      backLabel={t.recipe.back}
      refreshing={isRefetching && !swap.isPending}
      onRefresh={() => void refetch()}
      aside={
        r && data && !swap.isPending ? (
          <FavoriteButton recipe={r} favorite={data.favorite} />
        ) : null
      }
      footer={
        r && !swap.isPending ? (
          <LiquidButton
            label={own.cookStart}
            onPress={() =>
              router.push({
                pathname: "/food/cook/[mealId]",
                params: { mealId, people: String(count) },
              } as Href)
            }
          />
        ) : null
      }
    >
      {isPending ? (
        <>
          <Skeleton width="75%" height={36} />
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </>
      ) : isError || !meal || !r ? (
        <View className="gap-3">
          <Text className="text-base text-muted">{common.error}</Text>
          <Button
            label={common.retry}
            variant="secondary"
            onPress={() => void refetch()}
          />
        </View>
      ) : swap.isPending ? (
        <Hero tone="food" icon={FoodIcon} title={t.tonight.working} />
      ) : (
        <Animated.View entering={FadeInDown.duration(300)} className="gap-6">
          <View className="gap-3">
            <Text
              accessibilityRole="header"
              className="font-display text-[32px] leading-[41px] tracking-tight text-fg"
            >
              {r.title}
            </Text>
            <RecipeFacts recipe={r} servings={false} />
          </View>
          {swap.isError ? <ErrorNote text={t.tonight.failed} /> : null}
          <RecipeBlocks recipe={r} people={count} onPeople={setPeople} />
          <ThreadList
            color={colors.food}
            items={rows.map(({ title, hint, onPress }) => ({
              key: title,
              accessibilityLabel: title,
              onPress,
              content: (
                <View className="gap-0.5">
                  <Text className="font-medium text-base text-fg">{title}</Text>
                  <Text className="text-sm text-muted">{hint}</Text>
                </View>
              ),
              aside: <ArrowRightIcon size={16} color={colors.muted} />,
            }))}
          />
        </Animated.View>
      )}

      {sheet === "wish" ? (
        <WishSheet
          open
          onClose={close}
          onSubmit={(wish) => {
            setPeople(null);
            swap.mutate(wish);
          }}
        />
      ) : null}
      {sheet === "place" && meal ? (
        <PlaceSheet meal={meal} onClose={close} />
      ) : null}
    </Page>
  );
}
