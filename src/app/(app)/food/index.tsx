import { BubbleIcon } from "@/ui/bubble-icon";
import { Hero } from "@/ui/hero";
import { ThreadList } from "@/ui/thread-list";
import { LiquidButton } from "@/ui/liquid-button";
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
import { PrefsSheet, WishSheet } from "@/modules/food/sheets";
import { LinkedBlocks } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { BareInput } from "@/ui/chips";
import {
  ArrowRightIcon,
  BoltIcon,
  FoodIcon,
  ListIcon,
  MoonIcon,
} from "@/ui/icons";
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
  /** Consigne facultative du premier planning. */
  const [instruction, setInstruction] = useState("");

  return (
    <Page
      title={t.title}
      backLabel={t.title}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
      footer={
        data && !data.plan && !generate.isPending ? (
          <View className="gap-3">
            <Button
              label={t.prefs.title}
              variant="secondary"
              onPress={() => setPrefsOpen(true)}
            />
            <LiquidButton
              label={t.empty.cta}
              onPress={() => generate.mutate(instruction.trim() || null)}
            />
          </View>
        ) : null
      }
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
          instruction={instruction}
          onInstruction={setInstruction}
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
  instruction,
  onInstruction,
}: {
  pending: boolean;
  failed: boolean;
  instruction: string;
  onInstruction: (text: string) => void;
}) {
  const t = useFoodT();
  return (
    <Hero
      tone="food"
      icon={FoodIcon}
      title={pending ? t.empty.generating : t.empty.title}
      body={pending ? undefined : t.empty.body}
    >
      {!pending ? (
        <View className="w-full gap-4">
          <BareInput
            accessibilityLabel={t.change.title}
            placeholder={t.change.hint}
            value={instruction}
            onChangeText={onInstruction}
            maxLength={300}
          />
          {failed ? <ErrorNote text={t.empty.failed} /> : null}
        </View>
      ) : null}
    </Hero>
  );
}

function ErrorNote({ text }: { text: string }) {
  return (
    <Text
      accessibilityRole="alert"
      className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger"
    >
      {text}
    </Text>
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
  const meals = data.plan?.meals ?? [];

  return (
    <Animated.View entering={FadeInDown.duration(300)} className="gap-6">
      {!data.current ? (
        <Text className="rounded-3xl bg-food/10 px-5 py-3 text-sm text-soft">
          {t.stale}
        </Text>
      ) : null}

      <LinkedBlocks>
        {generating ? (
          <View className="flex-row items-center gap-5 rounded-4xl border border-fg/12 p-6">
            <BubbleIcon tone="food" icon={FoodIcon} size={72} lively />
            <Text className="flex-1 font-display text-lg tracking-tight text-soft">
              {t.change.working}
            </Text>
          </View>
        ) : (
          <Tonight data={data} />
        )}

        {/* La semaine, repas par repas ; la liste de courses et les favoris en pied de bloc. */}
        <ToneBlock tone="food" icon={ListIcon} title={t.week.title}>
          <ThreadList
            color={colors.food}
            items={WEEKDAYS.map((day) => {
              const dayMeals = meals.filter((m) => m.day === day);
              const isToday = data.current && day === data.weekday;
              return {
                key: String(day),
                outline: !isToday,
                content: (
                  <View className="flex-row gap-3">
                    <Text
                      className="w-10 text-xs font-semibold uppercase"
                      style={{
                        lineHeight: 24,
                        color: isToday ? colors.food : colors.muted,
                      }}
                    >
                      {dayName(day)}
                    </Text>
                    <View className="flex-1 gap-2">
                      {dayMeals.map((meal) => (
                        <Pressable
                          key={meal.id}
                          accessibilityRole="button"
                          onPress={() =>
                            router.push(`/food/recipe/${meal.id}` as Href)
                          }
                          className="active:opacity-60"
                        >
                          <Text
                            className={`text-base ${meal.status === "OUT" ? "text-muted line-through" : "text-fg"}`}
                            numberOfLines={1}
                          >
                            {meal.recipe.title}
                          </Text>
                          <Text className="text-xs text-muted">
                            {(meal.slot === "LUNCH"
                              ? t.week.lunch
                              : t.week.dinner) +
                              (meal.status !== "PLANNED"
                                ? ` · ${t.week.status[meal.status]}`
                                : "")}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ),
              };
            })}
          />
          <View className="flex-row flex-wrap gap-x-5 gap-y-2 border-t border-fg/8 pt-3">
            <LinkRow
              label={`${t.links.shopping} · ${fmt(t.shoppingCount, { count: data.toBuy })}`}
              onPress={() => router.push("/food/shopping" as Href)}
            />
            <LinkRow
              label={t.links.favorites}
              onPress={() => router.push("/food/favorites" as Href)}
            />
          </View>
        </ToneBlock>

        <WeekChange
          failed={generateFailed}
          disabled={generating}
          onSubmit={onGenerate}
        />
      </LinkedBlocks>

      <Button label={t.prefs.title} variant="ghost" onPress={onPrefs} />
    </Animated.View>
  );
}

/** Modifier la semaine en langage naturel, ou refaire le planning. */
function WeekChange({
  failed,
  disabled,
  onSubmit,
}: {
  failed: boolean;
  disabled: boolean;
  onSubmit: (instruction: string | null) => void;
}) {
  const t = useFoodT().change;
  const [text, setText] = useState("");
  return (
    <ToneBlock tone="food" icon={BoltIcon} title={t.title}>
      <Text className="text-sm text-muted">{t.hint}</Text>
      <BareInput
        accessibilityLabel={t.title}
        placeholder={t.placeholder}
        value={text}
        onChangeText={setText}
        maxLength={300}
        multiline
      />
      {failed ? <ErrorNote text={t.failed} /> : null}
      <View className="flex-row flex-wrap justify-between gap-2">
        <Button
          label={t.regenerate}
          variant="ghost"
          disabled={disabled}
          onPress={() => onSubmit(null)}
        />
        <Button
          label={t.apply}
          disabled={disabled || !text.trim()}
          onPress={() => {
            onSubmit(text.trim());
            setText("");
          }}
        />
      </View>
    </ToneBlock>
  );
}

/** Lien discret de pied de bloc (texte + flèche). */
function LinkRow({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={onPress}
      className="flex-row items-center gap-1.5 py-1 active:opacity-60"
    >
      <Text className="font-medium text-sm text-muted">{label}</Text>
      <ArrowRightIcon size={16} color={colors.muted} />
    </Pressable>
  );
}

/** Ce soir : la recette, une autre idée (avec envie), dehors ; ou 3 idées si rien n'est prévu. */
function Tonight({ data }: { data: FoodPage }) {
  const t = useFoodT();
  const tonight = data.tonight;
  const [wishing, setWishing] = useState(false);
  const swap = useFoodAction("swapMeal", (wish: string | null) => [
    tonight?.id,
    wish,
  ]);
  const out = useFoodAction("setMealStatus", (_: void) => [tonight?.id, "OUT"]);

  return (
    <ToneBlock tone="food" icon={FoodIcon} title={t.tonight.label}>
      {!tonight ? (
        <View className="gap-4">
          <View className="flex-row items-center gap-4">
            <BubbleIcon tone="food" icon={MoonIcon} size={56} />
            <Text className="flex-1 font-display text-xl text-fg">
              {t.tonight.none}
            </Text>
          </View>
          <TonightIdeas />
        </View>
      ) : swap.isPending ? (
        <AiWorking label={t.tonight.working} />
      ) : (
        <View className="gap-5">
          <View className="gap-2">
            <Text className="font-display text-[30px] leading-9 tracking-tight text-fg">
              {tonight.recipe.title}
            </Text>
            <View className="flex-row flex-wrap gap-2">
              <View className="rounded-full bg-fg/6 px-3 py-1">
                <Text className="text-sm text-fg">
                  {fmt(t.tonight.minutes, { count: tonight.recipe.minutes })}
                </Text>
              </View>
              {tonight.recipe.protein ? (
                <View className="rounded-full bg-sport/12 px-3 py-1">
                  <Text className="text-sm text-sport">{t.recipe.protein}</Text>
                </View>
              ) : null}
            </View>
          </View>
          {tonight.status === "PLANNED" ? (
            <>
              <Text className="text-sm text-soft">
                {tonight.missing.length
                  ? fmt(t.tonight.missing, {
                      list: tonight.missing.slice(0, 5).join(", "),
                    })
                  : t.tonight.ready}
              </Text>
              <View className="gap-3">
                <LiquidButton
                  label={t.tonight.recipe}
                  onPress={() =>
                    router.push(`/food/recipe/${tonight.id}` as Href)
                  }
                />
                <View className="flex-row flex-wrap gap-2">
                  <Button
                    label={t.tonight.other}
                    variant="secondary"
                    onPress={() => setWishing(true)}
                  />
                  <Button
                    label={t.tonight.out}
                    variant="ghost"
                    loading={out.isPending}
                    onPress={() => out.mutate()}
                  />
                </View>
              </View>
              {swap.isError ? <ErrorNote text={t.tonight.failed} /> : null}
            </>
          ) : (
            <Text className="text-base text-soft">
              {tonight.status === "OUT"
                ? t.tonight.outDone
                : tonight.status === "COOKED"
                  ? t.tonight.cooked
                  : t.tonight.other_done}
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
      <View className="items-start gap-3">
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
    <View className="border-t border-fg/8">
      {ideas.data.map((idea, i) => (
        <Animated.View
          key={idea.title}
          entering={FadeInDown.delay(i * 80).duration(260)}
          className={`gap-0.5 py-3 ${i > 0 ? "border-t border-fg/8" : ""}`}
        >
          <Text className="font-medium text-base text-fg">{idea.title}</Text>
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
