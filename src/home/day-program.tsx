import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import Animated, {
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";

import { MODULES } from "@/onboarding/model";
import { useTheme } from "@/theme/theme";
import { CheckIcon, PlusIcon } from "@/ui/icons";

import {
  fmt,
  useHabitToggle,
  useHomeT,
  useTaskStatus,
  type HomeData,
  type HomeTask,
} from "./model";

function Pill({ label, tone }: { label: string; tone?: "danger" }) {
  return (
    <View
      className={`rounded-full px-2 py-0.5 ${tone === "danger" ? "bg-danger/12" : "bg-fg/6"}`}
    >
      <Text
        className={`text-xs font-semibold ${tone === "danger" ? "text-danger" : "text-muted"}`}
      >
        {label}
      </Text>
    </View>
  );
}

/** Ligne cochable : la pastille se remplit de la couleur du module, petit rebond + haptique. */
function CheckRow({
  title,
  done,
  color,
  label,
  pills,
  onToggle,
}: {
  title: string;
  done: boolean;
  color: string;
  label: string;
  pills?: React.ReactNode;
  onToggle?: () => void;
}) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={label}
      disabled={!onToggle}
      onPress={() => {
        scale.set(
          withSequence(withSpring(0.8, { duration: 120 }), withSpring(1)),
        );
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onToggle?.();
      }}
      className="flex-row items-center gap-3 py-2"
    >
      <Animated.View
        style={[
          style,
          {
            borderColor: done ? color : undefined,
            backgroundColor: done ? color : undefined,
          },
        ]}
        className="size-7 items-center justify-center rounded-full border-2 border-fg/15"
      >
        {done ? <CheckIcon size={15} color="#ffffff" strokeWidth={3} /> : null}
      </Animated.View>
      <Text
        className={`flex-1 text-base ${done ? "text-muted line-through" : "text-fg"}`}
        numberOfLines={2}
      >
        {title}
      </Text>
      {pills}
    </Pressable>
  );
}

/** Programme du jour : tâches (et retards), séance, habitudes. Tout se coche ici. */
export function DayProgram({ data }: { data: HomeData }) {
  const t = useHomeT();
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
        {total > 0 ? (
          <Pill label={fmt(t.brief.todayCount, { done, total })} />
        ) : null}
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
                habit.moment !== "ANYTIME" ? (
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
