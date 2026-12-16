import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";

import { useT } from "@/i18n";
import { MODULES } from "@/onboarding/model";
import { useTheme } from "@/theme/theme";
import { CheckRow, Pill } from "@/ui/check-row";
import { PlusIcon } from "@/ui/icons";

import {
  fmt,
  useHabitToggle,
  useHomeT,
  useTaskStatus,
  type HomeData,
  type HomeTask,
} from "./model";

/** Programme du jour : tâches (et retards), séance, habitudes. Tout se coche ici. */
export function DayProgram({ data }: { data: HomeData }) {
  const t = useHomeT();
  const tApp = useT();
  const { colors } = useTheme();
  const taskStatus = useTaskStatus();
  const habitToggle = useHabitToggle();

  const items = [...data.overdue, ...data.tasks];
  const total = items.length + data.habits.length + (data.workout ? 1 : 0);
  const done =
    data.tasks.filter((task) => task.status === "DONE").length +
    data.habits.filter((habit) => habit.done).length +
    (data.workout?.done ? 1 : 0);

  const toneOf = (task: HomeTask) =>
    task.module ? colors[MODULES[task.module].tone] : colors.accent;
  const toggleTask = (task: HomeTask) =>
    taskStatus.mutate({
      id: task.id,
      status: task.status === "DONE" ? "TODO" : "DONE",
    });

  return (
    <Animated.View
      layout={LinearTransition}
      className="gap-3 rounded-4xl border border-fg/12 p-5"
    >
      <View className="flex-row items-center justify-between">
        <Text className="text-sm font-semibold text-accent">
          {t.brief.today}
        </Text>
        <View className="flex-row items-center gap-2">
          {total > 0 ? (
            <Pill label={fmt(t.brief.todayCount, { done, total })} />
          ) : null}
          {/* « + » : on dit ce qu'on prévoit, le dump range (comme le bouton central). */}
          {total > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tApp.tabs.dump}
              hitSlop={8}
              onPress={() => router.push("/dump")}
              className="size-8 items-center justify-center rounded-full bg-accent/12 active:opacity-70"
            >
              <PlusIcon size={16} color={colors.accent} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {total === 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/dump")}
          className="flex-row items-center gap-3 py-2"
        >
          <View className="size-7 items-center justify-center rounded-full bg-accent/12">
            <PlusIcon size={16} color={colors.accent} />
          </View>
          <Text className="flex-1 text-base text-soft">
            {t.brief.freeDayHint}
          </Text>
        </Pressable>
      ) : null}

      {items.length > 0 ? (
        <View>
          {items.map((task) => (
            <CheckRow
              key={task.id}
              title={task.title}
              done={task.status === "DONE"}
              color={toneOf(task)}
              label={fmt(
                task.status === "DONE" ? t.brief.markTodo : t.brief.markDone,
                {
                  title: task.title,
                },
              )}
              onToggle={() => toggleTask(task)}
              pills={
                "day" in task ? (
                  <Pill label={t.brief.overdue} tone="danger" />
                ) : task.time ? (
                  <Pill label={task.time} />
                ) : null
              }
            />
          ))}
        </View>
      ) : null}

      {data.workout ? (
        <View className="border-t border-fg/8 pt-2">
          <CheckRow
            title={data.workout.title}
            done={data.workout.done}
            color={colors.sport}
            label={data.workout.title}
            pills={
              data.workout.durationMin ? (
                <Pill
                  label={fmt(t.sport.minutes, {
                    count: data.workout.durationMin,
                  })}
                />
              ) : null
            }
          />
        </View>
      ) : null}

      {data.habits.length > 0 ? (
        <View className="border-t border-fg/8 pt-2">
          {data.habits.map((habit) => (
            <CheckRow
              key={habit.id}
              title={habit.name}
              done={habit.done}
              color={colors.routine}
              label={fmt(habit.done ? t.brief.markTodo : t.brief.markDone, {
                title: habit.name,
              })}
              onToggle={() =>
                habitToggle.mutate({ id: habit.id, done: !habit.done })
              }
              pills={
                habit.moment && habit.moment !== "ANYTIME" ? (
                  <Pill label={t.moments[habit.moment]} />
                ) : null
              }
            />
          ))}
        </View>
      ) : null}
    </Animated.View>
  );
}
