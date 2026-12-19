import { router, type Href } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useT } from "@/i18n";
import { useFoodT } from "@/i18n/food-messages";
import { useFoodOwnT } from "@/i18n/food-own-messages";
import { ErrorNote } from "@/modules/food/meal-slider";
import { fmt, useFavorites, useFoodAction } from "@/modules/food/model";
import { RecipeSheet } from "@/modules/food/recipe-parts";
import { TonePill } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { Hero } from "@/ui/hero";
import { ArrowRightIcon, HeartIcon } from "@/ui/icons";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ThreadList } from "@/ui/thread-list";
import { ToneBlock } from "@/ui/tone-block";

/** Recettes favorites : on les ouvre, et on les met au menu de ce soir. */
export default function FavoritesScreen() {
  const t = useFoodT().favorites;
  const own = useFoodOwnT();
  const common = useT().common;
  const { colors } = useTheme();
  const { data, isPending, isError, refetch, isRefetching } = useFavorites();
  const [openId, setOpenId] = useState<string | null>(null);
  const apply = useFoodAction(
    "applyFavorite",
    ({ favoriteId, mealId }: { favoriteId: string; mealId: string }) => [
      favoriteId,
      mealId,
    ],
  );
  const tonightId = data?.tonightMealId;
  // Retirée des favoris : elle quitte la liste, sa feuille se ferme avec.
  const open = data?.favorites.find((f) => f.id === openId);

  return (
    <Page
      title={t.title}
      backLabel={t.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
    >
      {isPending ? (
        <SkeletonCard lines={4} />
      ) : isError || !data ? (
        <View className="gap-3">
          <Text className="text-base text-muted">{common.error}</Text>
          <Button
            label={common.retry}
            variant="secondary"
            onPress={() => void refetch()}
          />
        </View>
      ) : data.favorites.length === 0 ? (
        <Hero
          tone="food"
          icon={HeartIcon}
          title={own.favoritesEmpty}
          body={own.favoritesHint}
        />
      ) : (
        <Animated.View entering={FadeInDown.duration(300)}>
          <ToneBlock
            tone="food"
            icon={HeartIcon}
            title={t.title}
            aside={
              <TonePill
                label={String(data.favorites.length)}
                color={colors.food}
              />
            }
          >
            <ThreadList
              color={colors.food}
              items={data.favorites.map((f) => ({
                key: f.id,
                accessibilityLabel: fmt(own.open, { name: f.title }),
                onPress: () => setOpenId(f.id),
                content: (
                  <View className="gap-0.5">
                    <Text className="font-medium text-base text-fg">
                      {f.title}
                    </Text>
                    <Text className="text-sm text-muted">
                      {fmt(t.minutes, { count: f.recipe.minutes })}
                    </Text>
                  </View>
                ),
                aside: <ArrowRightIcon size={16} color={colors.muted} />,
              }))}
            />
          </ToneBlock>
        </Animated.View>
      )}

      {open ? (
        <RecipeSheet
          key={open.id}
          recipe={open.recipe}
          favorite
          onClose={() => setOpenId(null)}
        >
          {apply.isError ? <ErrorNote text={own.error} /> : null}
          {tonightId ? (
            <Button
              label={t.use}
              loading={apply.isPending}
              onPress={() =>
                apply.mutate(
                  { favoriteId: open.id, mealId: tonightId },
                  {
                    onSuccess: () => {
                      setOpenId(null);
                      router.dismissTo("/food" as Href);
                    },
                  },
                )
              }
            />
          ) : null}
        </RecipeSheet>
      ) : null}
    </Page>
  );
}
