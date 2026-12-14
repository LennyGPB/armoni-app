import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useRoutinesT } from "@/i18n/routines-messages";
import { rpcOk } from "@/lib/rpc";
import {
  fmt,
  suggestIdeas,
  useRoutines,
  useRoutinesMutation,
  useToggleHabit,
  type HabitView,
} from "@/modules/routines/model";
import { HabitSheet } from "@/modules/routines/habit-sheet";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { CheckRow, Pill } from "@/ui/check-row";
import { Entity } from "@/ui/entity";
import { ListIcon, PlusIcon, RepeatIcon } from "@/ui/icons";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

/** Routines : habitudes du jour (cochables), allègement proposé, toutes les habitudes. */
export default function RoutinesScreen() {
  const t = useRoutinesT();
  const { colors } = useTheme();
  const { data, isPending, isError, refetch, isRefetching } = useRoutines();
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
          <Button
            label={t.new}
            onPress={() => setCreating(true)}
            icon={<PlusIcon size={18} color={colors.onAccent} />}
          />
        ) : null
      }
    >
      {isPending ? (
        <>
          <SkeletonCard lines={3} />
          <SkeletonCard lines={2} />
        </>
      ) : isError ? (
        <Text className="text-base text-muted">{t.ideas.failed}</Text>
      ) : habits.length === 0 ? (
        <Ideas />
      ) : (
        <Animated.View entering={FadeInDown.duration(300)} className="gap-4">
          <ToneBlock
            tone="routine"
            icon={RepeatIcon}
            title={t.today}
            aside={
              today.length > 0 ? (
                <Pill
                  label={fmt(t.todayCount, {
                    done: today.filter((h) => h.doneToday).length,
                    total: today.length,
                  })}
                />
              ) : null
            }
          >
            {today.length === 0 ? (
              <Text className="text-base text-soft">{t.restDay}</Text>
            ) : (
              today.map((habit) => (
                <CheckRow
                  key={habit.id}
                  title={habit.name}
                  done={habit.doneToday}
                  color={colors.routine}
                  label={fmt(habit.doneToday ? t.markUndo : t.markDone, {
                    name: habit.name,
                  })}
                  onToggle={() =>
                    toggle.mutate({ habitId: habit.id, done: !habit.doneToday })
                  }
                  pills={<StreakPill habit={habit} />}
                />
              ))
            )}
          </ToneBlock>

          {adjust?.adjustment ? <AdjustCard habit={adjust} /> : null}

          <ToneBlock
            tone="routine"
            icon={ListIcon}
            title={t.mine}
            aside={<Text className="text-sm text-muted">{habits.length}</Text>}
          >
            {habits.map((habit) => (
              <Pressable
                key={habit.id}
                accessibilityRole="button"
                onPress={() => router.push(`/routines/${habit.id}`)}
                className="flex-row items-center gap-3 py-2.5"
              >
                <Text className="flex-1 text-base text-fg" numberOfLines={1}>
                  {habit.name}
                </Text>
                {habit.status === "PAUSED" ? (
                  <Pill label={t.paused} />
                ) : (
                  <StreakPill habit={habit} />
                )}
              </Pressable>
            ))}
          </ToneBlock>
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

function StreakPill({ habit }: { habit: HabitView }) {
  const t = useRoutinesT();
  if (habit.streak.current === 0) return null;
  return (
    <Pill
      label={fmt(
        habit.streak.unit === "weeks" ? t.streakShortWeeks : t.streakShortDays,
        {
          count: habit.streak.current,
        },
      )}
    />
  );
}

/** Proposition d'allègement d'une habitude peu tenue. */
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
    <View className="gap-4 rounded-4xl border border-fg/12 p-5">
      <Text className="font-display text-xl text-fg">{t.adjust.title}</Text>
      <Text className="text-base leading-6 text-soft">{text}</Text>
      <View className="flex-row gap-2">
        <Button
          label={t.adjust.apply}
          loading={apply.isPending}
          disabled={dismiss.isPending}
          onPress={() => apply.mutate(undefined)}
          className="flex-1"
        />
        <Button
          label={t.adjust.dismiss}
          variant="ghost"
          loading={dismiss.isPending}
          disabled={apply.isPending}
          onPress={() => dismiss.mutate(undefined)}
        />
      </View>
    </View>
  );
}

/** Sans habitude : trois idées de l'IA, ajoutées d'un tap. */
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
    <View className="gap-4">
      <View className="gap-1.5">
        <Text className="font-display text-2xl text-fg">{t.ideas.title}</Text>
        <Text className="text-base text-muted">{t.ideas.hint}</Text>
      </View>
      {ideas.isPending ? (
        <View className="items-center gap-4 py-8">
          <Entity size="md" lively />
          <Text className="text-base text-soft">{t.ideas.loading}</Text>
        </View>
      ) : !ideas.data || ideas.data.length === 0 ? (
        <View className="gap-3">
          <Text className="text-base text-muted">{t.ideas.failed}</Text>
          <Button
            label={t.ideas.retry}
            variant="secondary"
            onPress={() => void ideas.refetch()}
          />
        </View>
      ) : (
        ideas.data.map((idea) => {
          const done = added.includes(idea.name);
          return (
            <Pressable
              key={idea.name}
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
              className="flex-row items-center gap-3 rounded-3xl border border-fg/12 bg-surface px-4 py-4"
            >
              <Text className="flex-1 text-base text-fg">{idea.name}</Text>
              <View
                className="size-8 items-center justify-center rounded-full"
                style={{ backgroundColor: done ? colors.routine : undefined }}
              >
                <PlusIcon size={18} color={done ? "#fff" : colors.routine} />
              </View>
            </Pressable>
          );
        })
      )}
    </View>
  );
}
