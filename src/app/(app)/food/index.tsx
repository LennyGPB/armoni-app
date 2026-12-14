import { router, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useT } from "@/i18n";
import { useFoodT } from "@/i18n/food-messages";
import {
  dayName,
  fmt,
  useFood,
  useFoodAction,
  useTonightIdeas,
  WEEKDAYS,
  type FoodPage,
} from "@/modules/food/model";
import { AiWorking } from "@/modules/food/ai-working";
import { ChangeSheet, PrefsSheet, WishSheet } from "@/modules/food/sheets";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { Pill } from "@/ui/check-row";
import { BareInput } from "@/ui/chips";
import { Entity } from "@/ui/entity";
import { ArrowRightIcon, FoodIcon, ListIcon } from "@/ui/icons";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

/** Alimentation : ce soir en grand, la semaine repas par repas, courses et favoris. */
export default function FoodScreen() {
  const t = useFoodT();
  const common = useT().common;
  const { data, isPending, isError, refetch, isRefetching } = useFood();
  const generate = useFoodAction(
    "generatePlanAction",
    (instruction: string | null) => [instruction],
  );
  const [prefsOpen, setPrefsOpen] = useState(false);

  return (
    <Page
      title={t.title}
      backLabel={t.title}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
    >
      {isPending ? (
        <>
          <SkeletonCard lines={3} />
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
      ) : !data.plan ? (
        <Starter
          pending={generate.isPending}
          failed={generate.isError}
          onGenerate={(instruction) => generate.mutate(instruction)}
          onPrefs={() => setPrefsOpen(true)}
        />
      ) : (
        <Planned
          data={data}
          generating={generate.isPending}
          generateFailed={generate.isError}
          onGenerate={(instruction) => generate.mutate(instruction)}
          onPrefs={() => setPrefsOpen(true)}
        />
      )}

      {data ? (
        <PrefsSheet
          key={JSON.stringify(data.settings)}
          open={prefsOpen}
          onClose={() => setPrefsOpen(false)}
          settings={data.settings}
        />
      ) : null}
    </Page>
  );
}

/** Pas encore de planning : une consigne facultative, puis l'IA prépare la semaine. */
function Starter({
  pending,
  failed,
  onGenerate,
  onPrefs,
}: {
  pending: boolean;
  failed: boolean;
  onGenerate: (instruction: string | null) => void;
  onPrefs: () => void;
}) {
  const t = useFoodT();
  const [instruction, setInstruction] = useState("");
  return (
    <Animated.View
      entering={FadeInDown.duration(300)}
      className="items-center gap-6 pt-4"
    >
      <Entity size="lg" lively={pending} />
      <View className="items-center gap-2">
        <Text className="text-center font-display text-2xl text-fg">
          {pending ? t.empty.generating : t.empty.title}
        </Text>
        {!pending ? (
          <Text className="text-center text-base leading-6 text-soft">
            {t.empty.body}
          </Text>
        ) : null}
      </View>
      {!pending ? (
        <View className="w-full gap-4">
          <BareInput
            accessibilityLabel={t.change.title}
            placeholder={t.change.hint}
            value={instruction}
            onChangeText={setInstruction}
            maxLength={300}
          />
          {failed ? (
            <Text className="text-sm text-danger">{t.empty.failed}</Text>
          ) : null}
          <Button
            label={t.empty.cta}
            onPress={() => onGenerate(instruction.trim() || null)}
          />
          <Button label={t.prefs.title} variant="ghost" onPress={onPrefs} />
        </View>
      ) : null}
    </Animated.View>
  );
}

function Planned({
  data,
  generating,
  generateFailed,
  onGenerate,
  onPrefs,
}: {
  data: FoodPage;
  generating: boolean;
  generateFailed: boolean;
  onGenerate: (instruction: string | null) => void;
  onPrefs: () => void;
}) {
  const t = useFoodT();
  const { colors } = useTheme();
  const [changing, setChanging] = useState(false);
  const meals = data.plan?.meals ?? [];

  return (
    <Animated.View entering={FadeInDown.duration(300)} className="gap-4">
      {!data.current ? (
        <Text className="text-sm text-muted">{t.stale}</Text>
      ) : null}

      {generating ? (
        <View className="items-center gap-4 rounded-4xl border border-fg/12 p-6">
          <Entity size="md" lively />
          <Text className="font-display text-lg text-soft">
            {t.change.working}
          </Text>
        </View>
      ) : (
        <Tonight data={data} />
      )}

      <ToneBlock tone="food" icon={ListIcon} title={t.week.title}>
        {WEEKDAYS.map((day) => {
          const dayMeals = meals.filter((m) => m.day === day);
          const isToday = data.current && day === data.weekday;
          return (
            <View key={day} className="flex-row gap-3 py-1.5">
              <Text
                className="w-12 pt-0.5 text-xs font-semibold uppercase"
                style={{ color: isToday ? colors.food : colors.muted }}
              >
                {dayName(day)}
              </Text>
              <View className="flex-1 gap-1.5">
                {dayMeals.map((meal) => (
                  <Pressable
                    key={meal.id}
                    accessibilityRole="button"
                    onPress={() =>
                      router.push(`/food/recipe/${meal.id}` as Href)
                    }
                    className="flex-row items-center gap-2.5"
                  >
                    <View
                      className="size-2.5 rounded-full border-2"
                      style={{
                        borderColor: colors.food,
                        backgroundColor:
                          meal.status === "PLANNED" ? undefined : colors.food,
                      }}
                    />
                    <Text
                      className={`flex-1 text-base ${meal.status === "OUT" ? "text-muted line-through" : "text-fg"}`}
                      numberOfLines={1}
                    >
                      {meal.recipe.title}
                    </Text>
                    <Text className="text-xs text-muted">
                      {meal.slot === "LUNCH" ? t.week.lunch : t.week.dinner}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          );
        })}
      </ToneBlock>

      <View className="overflow-hidden rounded-4xl border border-fg/12">
        <LinkRow
          label={t.links.shopping}
          aside={fmt(t.shoppingCount, { count: data.toBuy })}
          onPress={() => router.push("/food/shopping" as Href)}
        />
        <View className="mx-5 h-px bg-fg/8" />
        <LinkRow
          label={t.links.favorites}
          aside={data.favorites > 0 ? String(data.favorites) : undefined}
          onPress={() => router.push("/food/favorites" as Href)}
        />
      </View>

      {generateFailed ? (
        <Text className="text-sm text-danger">{t.change.failed}</Text>
      ) : null}
      <View className="gap-2">
        <Button
          label={t.change.title}
          variant="secondary"
          disabled={generating}
          onPress={() => setChanging(true)}
        />
        <Button label={t.prefs.title} variant="ghost" onPress={onPrefs} />
      </View>

      <ChangeSheet
        open={changing}
        onClose={() => setChanging(false)}
        onSubmit={onGenerate}
      />
    </Animated.View>
  );
}

function LinkRow({
  label,
  aside,
  onPress,
}: {
  label: string;
  aside?: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="flex-row items-center gap-3 px-5 py-4"
    >
      <Text className="flex-1 text-base font-medium text-fg">{label}</Text>
      {aside ? <Text className="text-sm text-muted">{aside}</Text> : null}
      <ArrowRightIcon size={18} color={colors.muted} />
    </Pressable>
  );
}

/** Ce soir : la recette, une autre idée (avec envie), dehors ; ou 3 idées si rien n'est prévu. */
function Tonight({ data }: { data: FoodPage }) {
  const t = useFoodT().tonight;
  const tonight = data.tonight;
  const [wishing, setWishing] = useState(false);
  const swap = useFoodAction("swapMeal", (wish: string | null) => [
    tonight?.id,
    wish,
  ]);
  const out = useFoodAction("setMealStatus", (_: void) => [tonight?.id, "OUT"]);

  return (
    <ToneBlock tone="food" icon={FoodIcon} title={t.label}>
      {!tonight ? (
        <TonightIdeas />
      ) : swap.isPending ? (
        <AiWorking label={t.working} />
      ) : (
        <View className="gap-4">
          <View className="gap-2">
            <Text className="font-display text-[28px] leading-9 tracking-tight text-fg">
              {tonight.recipe.title}
            </Text>
            <View className="flex-row">
              <Pill label={fmt(t.minutes, { count: tonight.recipe.minutes })} />
            </View>
          </View>
          {tonight.status === "PLANNED" ? (
            <>
              <Text className="text-sm text-soft">
                {tonight.missing.length
                  ? fmt(t.missing, {
                      list: tonight.missing.slice(0, 5).join(", "),
                    })
                  : t.ready}
              </Text>
              <Button
                label={t.recipe}
                onPress={() =>
                  router.push(`/food/recipe/${tonight.id}` as Href)
                }
              />
              <View className="flex-row gap-2">
                <Button
                  label={t.other}
                  variant="secondary"
                  className="flex-1 px-4"
                  onPress={() => setWishing(true)}
                />
                <Button
                  label={t.out}
                  variant="ghost"
                  className="px-4"
                  loading={out.isPending}
                  onPress={() => out.mutate()}
                />
              </View>
              {swap.isError ? (
                <Text className="text-sm text-danger">{t.failed}</Text>
              ) : null}
            </>
          ) : (
            <Text className="text-base text-soft">
              {tonight.status === "OUT"
                ? t.outDone
                : tonight.status === "COOKED"
                  ? t.cooked
                  : t.other_done}
            </Text>
          )}
          <WishSheet
            open={wishing}
            onClose={() => setWishing(false)}
            onSubmit={(wish) => swap.mutate(wish)}
          />
        </View>
      )}
    </ToneBlock>
  );
}

function TonightIdeas() {
  const t = useFoodT().tonight;
  const ideas = useTonightIdeas();
  if (ideas.isPending) return <AiWorking label={t.ideasLoading} />;
  if (!ideas.data)
    return (
      <View className="gap-4">
        <Text className="font-display text-xl text-fg">{t.none}</Text>
        {ideas.isError ? (
          <Text className="text-sm text-muted">{t.ideasFailed}</Text>
        ) : null}
        <Button
          label={t.ideas}
          variant="secondary"
          onPress={() => ideas.mutate()}
        />
      </View>
    );
  if (ideas.data.length === 0)
    return <Text className="text-sm text-muted">{t.ideasFailed}</Text>;
  return (
    <View>
      {ideas.data.map((idea, i) => (
        <Animated.View
          key={idea.title}
          entering={FadeInDown.delay(i * 80).duration(260)}
          className="gap-0.5 py-2.5"
        >
          <Text className="text-base font-medium text-fg">{idea.title}</Text>
          <Text className="text-xs text-muted" numberOfLines={1}>
            {idea.minutes} min ·{" "}
            {idea.ingredients
              .slice(0, 4)
              .map((x) => x.name)
              .join(", ")}
          </Text>
        </Animated.View>
      ))}
    </View>
  );
}
