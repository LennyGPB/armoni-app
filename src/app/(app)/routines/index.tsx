import { BubbleIcon } from "@/ui/bubble-icon";
import { CheckChain } from "@/ui/check-chain";
import { ThreadList } from "@/ui/thread-list";
import { LiquidButton } from "@/ui/liquid-button";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useRoutinesT } from "@/i18n/routines-messages";
import { useRoutinesOwnT } from "@/i18n/routines-own-messages";
import { rpcOk } from "@/lib/rpc";
import { formatDay } from "@/modules/life";
import {
  describeFrequency,
  fmt,
  HABIT_MOMENTS,
  suggestIdeas,
  useRoutines,
  useRoutinesMutation,
  useToggleHabit,
  type HabitView,
} from "@/modules/routines/model";
import { HabitSheet } from "@/modules/routines/habit-sheet";
import {
  BlobPlus,
  Eyebrow,
  LinkedBlocks,
  LiquidTube,
  TonePill,
} from "@/modules/routines/liquid-parts";
import { aspirationLabel } from "@/onboarding/aspiration";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { ArrowRightIcon, LeafIcon, ListIcon, RepeatIcon } from "@/ui/icons";
import { LoadError } from "@/ui/load-error";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

/** En pause à la main, ou le temps d'un voyage. */
const paused = (habit: HabitView) =>
  habit.status === "PAUSED" || Boolean(habit.pausedUntil);

/** Routines : habitudes du jour (cochables), allègement proposé, toutes les habitudes. */
export default function RoutinesScreen() {
  const t = useRoutinesT();
  const own = useRoutinesOwnT();
  const { colors } = useTheme();
  const { data, isPending, refetch, isRefetching } = useRoutines();
  const toggle = useToggleHabit();
  const [creating, setCreating] = useState(false);

  const habits = data?.habits ?? [];
  const today = habits.filter((h) => h.dueToday);
  const adjust = habits.find((h) => h.adjustment);

  return (
    <Page
      title={t.title}
      backLabel={t.detail.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
      footer={
        data ? (
          <LiquidButton label={t.new} onPress={() => setCreating(true)} />
        ) : null
      }
    >
      {isPending ? (
        <>
          <SkeletonCard lines={3} />
          <SkeletonCard lines={2} />
        </>
      ) : !data ? (
        <LoadError onRetry={() => void refetch()} />
      ) : habits.length === 0 ? (
        <Ideas />
      ) : (
        <Animated.View entering={FadeInDown.duration(300)}>
          <LinkedBlocks>
            <TodayBlock
              habits={today}
              onToggle={(habit) =>
                toggle.mutate({ habitId: habit.id, done: !habit.doneToday })
              }
            />
            {adjust?.adjustment ? <AdjustCard habit={adjust} /> : null}
            <ToneBlock
              tone="routine"
              icon={ListIcon}
              title={t.mine}
              aside={
                <Text className="text-sm text-muted">{habits.length}</Text>
              }
            >
              <ThreadList
                color={colors.routine}
                items={habits.map((habit) => ({
                  key: habit.id,
                  outline: paused(habit),
                  accessibilityLabel: habit.name,
                  onPress: () => router.push(`/routines/${habit.id}`),
                  content: (
                    <View
                      className={`gap-0.5 ${paused(habit) ? "opacity-60" : ""}`}
                    >
                      <Text className="text-base text-fg" numberOfLines={2}>
                        {habit.name}
                      </Text>
                      <Text className="text-xs text-muted" numberOfLines={1}>
                        {paused(habit)
                          ? habit.pausedUntil
                            ? fmt(own.pausedUntil, {
                                date: formatDay(habit.pausedUntil),
                              })
                            : t.paused
                          : [
                              describeFrequency(habit, t),
                              habit.streak.current > 0
                                ? fmt(
                                    habit.streak.unit === "weeks"
                                      ? t.streakWeeks
                                      : t.streakDays,
                                    { count: habit.streak.current },
                                  )
                                : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                      </Text>
                    </View>
                  ),
                  aside: <ArrowRightIcon size={16} color={colors.muted} />,
                }))}
              />
            </ToneBlock>
          </LinkedBlocks>
        </Animated.View>
      )}

      <HabitSheet
        open={creating}
        onClose={() => setCreating(false)}
        aspirations={data?.aspirations ?? []}
      />
    </Page>
  );
}

const GROUPS = [...HABIT_MOMENTS, "ANYTIME"] as const;

/** « Aujourd'hui » : jauge liquide, puis les habitudes prévues par moment ; la goutte se remplit. */
function TodayBlock({
  habits,
  onToggle,
}: {
  habits: HabitView[];
  onToggle: (habit: HabitView) => void;
}) {
  const t = useRoutinesT();
  const { colors } = useTheme();
  const done = habits.filter((h) => h.doneToday).length;
  const count = fmt(t.todayCount, { done, total: habits.length });
  return (
    <ToneBlock
      tone="routine"
      icon={RepeatIcon}
      title={t.today}
      aside={
        habits.length > 0 ? (
          <TonePill label={count} color={colors.routine} />
        ) : null
      }
    >
      {habits.length === 0 ? (
        <Text className="text-sm text-soft">{t.restDay}</Text>
      ) : (
        <View className="gap-4 pt-2">
          <LiquidTube
            percent={(done / habits.length) * 100}
            color={colors.routine}
            label={t.todayLabel}
          />
          {GROUPS.map((group) => {
            const items = habits.filter(
              (h) => (h.moment ?? "ANYTIME") === group,
            );
            if (items.length === 0) return null;
            return (
              <View key={group} className="gap-1">
                {group === "ANYTIME" &&
                habits.every(
                  (h) => (h.moment ?? "ANYTIME") === group,
                ) ? null : (
                  <Eyebrow>{t.moments[group]}</Eyebrow>
                )}
                <CheckChain
                  color={colors.routine}
                  rows={items.map((habit) => ({
                    key: habit.id,
                    done: habit.doneToday,
                    label: fmt(habit.doneToday ? t.markUndo : t.markDone, {
                      name: habit.name,
                    }),
                    onToggle: () => onToggle(habit),
                    content: (
                      <>
                        <View className="flex-1 gap-0.5">
                          <Text
                            className={`text-base leading-snug ${habit.doneToday ? "text-muted line-through" : "text-fg"}`}
                            numberOfLines={2}
                          >
                            {habit.name}
                          </Text>
                          {habit.targetMinutes ? (
                            <Text className="text-xs text-muted">
                              {fmt(t.minutes, { count: habit.targetMinutes })}
                            </Text>
                          ) : null}
                        </View>
                        {habit.doneToday ? (
                          <TonePill
                            color={colors.routine}
                            label={fmt(
                              habit.streak.unit === "weeks"
                                ? t.streakShortWeeks
                                : t.streakShortDays,
                              { count: Math.max(1, habit.streak.current) },
                            )}
                          />
                        ) : null}
                      </>
                    ),
                  }))}
                />
              </View>
            );
          })}
        </View>
      )}
    </ToneBlock>
  );
}

/** Proposition d'allègement d'une habitude peu tenue (suggestion de l'entité). */
function AdjustCard({ habit }: { habit: HabitView }) {
  const t = useRoutinesT();
  const apply = useRoutinesMutation(() =>
    rpcOk("routines", "applyAdjustment", habit.id),
  );
  const dismiss = useRoutinesMutation(() =>
    rpcOk("routines", "dismissAdjustment", habit.id),
  );
  const a = habit.adjustment!;
  const text =
    a.kind === "frequency"
      ? fmt(t.adjust.frequency, { name: habit.name, count: a.timesPerWeek })
      : a.kind === "duration"
        ? fmt(t.adjust.duration, { name: habit.name, minutes: a.minutes })
        : fmt(t.adjust.pause, { name: habit.name });
  return (
    <ToneBlock tone="entity" icon={LeafIcon} title={t.adjust.title}>
      <Text className="text-sm leading-6 text-soft">{text}</Text>
      <View className="flex-row justify-end gap-2">
        <Button
          label={t.adjust.dismiss}
          variant="ghost"
          loading={dismiss.isPending}
          disabled={apply.isPending}
          onPress={() => dismiss.mutate(undefined)}
        />
        <Button
          label={t.adjust.apply}
          loading={apply.isPending}
          disabled={dismiss.isPending}
          onPress={() => apply.mutate(undefined)}
        />
      </View>
    </ToneBlock>
  );
}

/** Sans habitude : trois idées de l'IA, ajoutées d'un tap (le « + » en goutte). */
function Ideas() {
  const t = useRoutinesT();
  const { colors } = useTheme();
  const ideas = useQuery({
    queryKey: ["routines", "ideas"],
    queryFn: suggestIdeas,
    staleTime: Infinity,
  });
  const [added, setAdded] = useState<string[]>([]);
  const add = useRoutinesMutation(
    (idea: NonNullable<typeof ideas.data>[number]) =>
      rpcOk("routines", "createHabit", idea),
  );

  return (
    <ToneBlock tone="routine" icon={LeafIcon} title={t.ideas.title}>
      <Text className="text-sm text-soft">{t.ideas.hint}</Text>
      {ideas.isPending ? (
        <View className="flex-row items-center gap-5 py-4">
          <BubbleIcon tone="routine" icon={LeafIcon} size={72} lively />
          <Text className="flex-1 font-display text-lg leading-6 text-soft">
            {t.ideas.loading}
          </Text>
        </View>
      ) : !ideas.data || ideas.data.length === 0 ? (
        <View className="items-start gap-2 py-2">
          <Text className="text-sm text-soft">{t.ideas.failed}</Text>
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => void ideas.refetch()}
          >
            <Text className="font-medium text-sm text-accent">
              {t.ideas.retry}
            </Text>
          </Pressable>
        </View>
      ) : (
        <View>
          {ideas.data.map((idea, i) => {
            const done = added.includes(idea.name);
            return (
              <Animated.View
                key={idea.name}
                entering={FadeInDown.delay(i * 80).duration(300)}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={fmt(done ? t.ideas.added : t.ideas.add, {
                    name: idea.name,
                  })}
                  disabled={done}
                  onPress={() =>
                    add.mutate(idea, {
                      onSuccess: () => setAdded((a) => [...a, idea.name]),
                    })
                  }
                  className={`flex-row items-center gap-4 py-4 ${i > 0 ? "border-t border-fg/8" : ""} ${done ? "opacity-60" : ""}`}
                >
                  <View className="flex-1 gap-1">
                    <Text className="font-display text-lg leading-6 tracking-tight text-fg">
                      {idea.name}
                    </Text>
                    <Text className="text-sm text-muted">
                      {[
                        describeFrequency(idea, t),
                        idea.moment ? t.moments[idea.moment] : null,
                        idea.targetMinutes
                          ? fmt(t.minutes, { count: idea.targetMinutes })
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                    {idea.aspiration ? (
                      <View className="mt-1 self-start">
                        <TonePill
                          color={colors.routine}
                          label={fmt(t.detail.linkedTo, {
                            aspiration: aspirationLabel(idea.aspiration),
                          })}
                        />
                      </View>
                    ) : null}
                  </View>
                  <BlobPlus done={done} color={colors.routine} />
                </Pressable>
              </Animated.View>
            );
          })}
        </View>
      )}
    </ToneBlock>
  );
}
