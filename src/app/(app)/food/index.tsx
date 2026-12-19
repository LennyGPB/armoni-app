import { router, type Href } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useT } from "@/i18n";
import { useFoodT } from "@/i18n/food-messages";
import { useFoodOwnT } from "@/i18n/food-own-messages";
import { AiWorking } from "@/modules/food/ai-working";
import {
  ErrorNote,
  firstMeal,
  MealSlider,
  sortMeals,
} from "@/modules/food/meal-slider";
import {
  fmt,
  useFood,
  useFoodAction,
  useTonightIdeas,
  type FoodPage,
  type Recipe,
} from "@/modules/food/model";
import { RecipeSheet } from "@/modules/food/recipe-parts";
import { ChangeSheet, PrefsSheet } from "@/modules/food/sheets";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { BareInput } from "@/ui/chips";
import { Hero } from "@/ui/hero";
import { ArrowRightIcon, FoodIcon, MoonIcon } from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ThreadList } from "@/ui/thread-list";
import { ToneBlock } from "@/ui/tone-block";

/** Alimentation : la semaine qui se touche, un repas par carte, puis courses, favoris et réglages. */
export default function FoodScreen() {
  const t = useFoodT();
  const common = useT().common;
  const { data, isPending, isError, refetch, isRefetching } = useFood();
  // Ici et pas dans la feuille : elle se ferme, l'attente (~40 s) se voit sur la page.
  const generate = useFoodAction(
    "generatePlanAction",
    (instruction: string | null) => [instruction],
  );
  const [sheet, setSheet] = useState<"change" | "prefs" | null>(null);
  const close = () => setSheet(null);
  /** Consigne facultative du premier planning. */
  const [instruction, setInstruction] = useState("");
  /** Carte affichée ; null : celle de ce soir. */
  const [picked, setPicked] = useState<number | null>(null);

  const meals = sortMeals(data?.plan?.meals ?? []);
  const index = data
    ? Math.min(picked ?? firstMeal(data, meals), Math.max(0, meals.length - 1))
    : 0;
  const meal = meals.at(index);

  const footer =
    !data || generate.isPending ? null : !data.plan ? (
      <View className="gap-3">
        <Button
          label={t.prefs.title}
          variant="secondary"
          onPress={() => setSheet("prefs")}
        />
        <LiquidButton
          label={t.empty.cta}
          onPress={() => generate.mutate(instruction.trim() || null)}
        />
      </View>
    ) : !data.current ? (
      <LiquidButton
        label={t.change.regenerate}
        onPress={() => generate.mutate(null)}
      />
    ) : meal ? (
      <LiquidButton
        label={t.tonight.recipe}
        onPress={() => router.push(`/food/recipe/${meal.id}` as Href)}
      />
    ) : null;

  return (
    <Page
      title={t.title}
      backLabel={t.title}
      refreshing={isRefetching && !generate.isPending}
      onRefresh={() => void refetch()}
      footer={footer}
    >
      {isPending ? (
        <>
          <SkeletonCard lines={1} />
          <SkeletonCard lines={5} />
        </>
      ) : isError || !data ? (
        <View className="gap-3">
          <Text className="text-base text-muted">{common.error}</Text>
          <Button
            label={common.retry}
            variant="secondary"
            onPress={() => void refetch()}
          />
        </View>
      ) : generate.isPending ? (
        <Hero
          tone="food"
          icon={FoodIcon}
          title={data.plan ? t.change.working : t.empty.generating}
        />
      ) : !data.plan ? (
        <Hero
          tone="food"
          icon={FoodIcon}
          title={t.empty.title}
          body={t.empty.body}
        >
          <View className="w-full gap-4">
            <BareInput
              accessibilityLabel={t.change.title}
              placeholder={t.change.hint}
              value={instruction}
              onChangeText={setInstruction}
              maxLength={300}
            />
            {generate.isError ? <ErrorNote text={t.empty.failed} /> : null}
          </View>
        </Hero>
      ) : (
        <Animated.View entering={FadeInDown.duration(300)} className="gap-6">
          {generate.isError ? <ErrorNote text={t.change.failed} /> : null}
          {!data.current ? (
            <Text className="rounded-3xl bg-food/10 px-5 py-3 text-sm text-soft">
              {t.stale}
            </Text>
          ) : null}
          {meals.length > 0 ? (
            <MealSlider
              // Nouveau planning : on repart sur le repas de ce soir.
              key={data.plan.id}
              data={data}
              meals={meals}
              index={index}
              onIndex={setPicked}
            />
          ) : null}
          {data.current && !data.tonight ? <Tonight /> : null}
          <Links data={data} onSheet={setSheet} />
        </Animated.View>
      )}

      {sheet === "change" ? (
        <ChangeSheet
          onClose={close}
          onRun={(text) => {
            close();
            setPicked(null);
            generate.mutate(text);
          }}
        />
      ) : null}
      {sheet === "prefs" && data ? (
        <PrefsSheet open onClose={close} settings={data.settings} />
      ) : null}
    </Page>
  );
}

/** Courses, favoris, modifier, préférences : une ligne chacun. */
function Links({
  data,
  onSheet,
}: {
  data: FoodPage;
  onSheet: (sheet: "change" | "prefs") => void;
}) {
  const t = useFoodT();
  const own = useFoodOwnT();
  const { colors } = useTheme();
  const rows = [
    {
      title: t.links.shopping,
      hint: fmt(t.shoppingCount, { count: data.toBuy }),
      onPress: () => router.push("/food/shopping" as Href),
    },
    {
      title: t.links.favorites,
      hint: fmt(own.favorites, { count: data.favorites }),
      onPress: () => router.push("/food/favorites" as Href),
    },
    {
      title: own.change,
      hint: own.changeHint,
      onPress: () => onSheet("change"),
    },
    {
      title: t.prefs.title,
      hint: `${fmt(t.recipe.servings, { count: data.settings.people })} · ${t.prefs.slotOptions[data.settings.slots]}`,
      onPress: () => onSheet("prefs"),
    },
  ];
  return (
    <ThreadList
      color={colors.food}
      items={rows.map(({ title, hint, onPress }) => ({
        key: title,
        accessibilityLabel: title,
        onPress,
        content: (
          <View className="gap-0.5">
            <Text className="font-medium text-base text-fg">{title}</Text>
            <Text numberOfLines={1} className="text-sm text-muted">
              {hint}
            </Text>
          </View>
        ),
        aside: <ArrowRightIcon size={16} color={colors.muted} />,
      }))}
    />
  );
}

/** Rien de prévu ce soir : 3 idées, à lire dans une feuille. */
function Tonight() {
  const t = useFoodT().tonight;
  const own = useFoodOwnT();
  const { colors } = useTheme();
  const ideas = useTonightIdeas();
  const [open, setOpen] = useState<Recipe | null>(null);
  const none = ideas.isError || ideas.data?.length === 0;
  return (
    <ToneBlock tone="food" icon={MoonIcon} title={t.none}>
      {ideas.isPending ? (
        <AiWorking label={t.ideasLoading} />
      ) : ideas.data && !none ? (
        <ThreadList
          color={colors.food}
          items={ideas.data.map((idea) => ({
            key: idea.title,
            accessibilityLabel: fmt(own.open, { name: idea.title }),
            onPress: () => setOpen(idea),
            content: (
              <View className="gap-0.5">
                <Text className="font-medium text-base text-fg">
                  {idea.title}
                </Text>
                <Text className="text-sm text-muted">
                  {fmt(t.minutes, { count: idea.minutes })}
                </Text>
              </View>
            ),
            aside: <ArrowRightIcon size={16} color={colors.muted} />,
          }))}
        />
      ) : (
        <View className="gap-3 py-2">
          {none ? (
            <Text className="text-sm text-muted">{t.ideasFailed}</Text>
          ) : null}
          <Button
            label={t.ideas}
            variant="secondary"
            onPress={() => ideas.mutate()}
          />
        </View>
      )}
      {open ? (
        <RecipeSheet
          recipe={open}
          favorite={false}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </ToneBlock>
  );
}
