import { router } from "expo-router";
import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useT } from "@/i18n";
import { useFoodT } from "@/i18n/food-messages";
import { fmt, useFavorites, useFoodAction } from "@/modules/food/model";
import { Button } from "@/ui/button";
import { FoodIcon } from "@/ui/icons";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

/** Recettes favorites, à remettre au menu de ce soir. */
export default function FavoritesScreen() {
  const t = useFoodT().favorites;
  const common = useT().common;
  const { data, isPending, isError, refetch, isRefetching } = useFavorites();
  const apply = useFoodAction(
    "applyFavorite",
    ({ favoriteId, mealId }: { favoriteId: string; mealId: string }) => [
      favoriteId,
      mealId,
    ],
  );
  const tonightId = data?.tonightMealId;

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
        <Text className="text-sm text-muted">{t.empty}</Text>
      ) : (
        <Animated.View entering={FadeInDown.duration(300)}>
          <ToneBlock
            tone="food"
            icon={FoodIcon}
            title={t.title}
            aside={
              <Text className="text-xs font-semibold text-food">
                {data.favorites.length}
              </Text>
            }
          >
            <View>
              {data.favorites.map((f, i) => (
                <View
                  key={f.id}
                  className={`flex-row items-center gap-4 py-3 ${i > 0 ? "border-t border-fg/8" : ""}`}
                >
                  <View className="flex-1 gap-0.5">
                    <Text className="font-display text-lg tracking-tight text-fg">
                      {f.title}
                    </Text>
                    <Text className="text-sm text-muted">
                      {fmt(t.minutes, { count: f.recipe.minutes })}
                    </Text>
                  </View>
                  {tonightId ? (
                    <Button
                      label={t.use}
                      variant="secondary"
                      className="h-11 px-4"
                      loading={
                        apply.isPending && apply.variables?.favoriteId === f.id
                      }
                      disabled={apply.isPending}
                      onPress={() =>
                        apply.mutate(
                          { favoriteId: f.id, mealId: tonightId },
                          { onSuccess: () => router.back() },
                        )
                      }
                    />
                  ) : null}
                </View>
              ))}
            </View>
          </ToneBlock>
        </Animated.View>
      )}
    </Page>
  );
}
