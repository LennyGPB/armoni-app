import { CheckChain } from "@/ui/check-chain";
import { useTheme } from "@/theme/theme";
import { router, type Href } from "expo-router";
import { Pressable, Text, View } from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";

import { deviceLocale, useT } from "@/i18n";
import { useSportSessionT } from "@/i18n/sport-session-messages";
import {
  ArrowRightIcon,
  DumbbellIcon,
  ListIcon,
  PlusIcon,
  RepeatIcon,
} from "@/ui/icons";

import { BlobAction, HomeBlock, LinkedBlocks } from "./blob";
import {
  fmt,
  useHabitToggle,
  useHomeT,
  useTaskStatus,
  useWorkoutDone,
  type HomeData,
  type HomeTask,
  type Moment,
} from "./model";

/** Titre (2 lignes max), puis les détails en petit gris dessous. */
function ItemText({
  title,
  detail,
  done,
}: {
  title: string;
  detail?: (string | null)[];
  done: boolean;
}) {
  const line = (detail ?? []).filter(Boolean).join(" · ");
  return (
    <View className="min-w-0 flex-1 gap-0.5">
      <Text
        numberOfLines={2}
        className={`text-base leading-snug ${done ? "text-muted line-through" : "text-fg"}`}
      >
        {title}
      </Text>
      {line ? <Text className="text-xs text-muted">{line}</Text> : null}
    </View>
  );
}

/** Heure (ou date du retard) en pastille, largeur fixe : les titres s'alignent. */
function TimePill({
  when,
  overdue,
}: {
  when: string | null;
  overdue: boolean;
}) {
  const box = overdue ? "bg-accent/12" : when ? "bg-fg/6" : "";
  const text = overdue ? "text-accent" : when ? "text-soft" : "text-muted";
  return (
    <View className={`w-14 items-center rounded-full py-1 ${box}`}>
      <Text className={`font-display text-sm ${text}`}>{when ?? "—"}</Text>
    </View>
  );
}

/**
 * Programme du jour (comme le web) : « Aujourd'hui » et « + », puis un bloc par catégorie
 * (tâches avec le retard en tête, séance, habitudes).
 */
export function DayProgram({ data }: { data: HomeData }) {
  const t = useHomeT();
  const tc = useT();
  const { colors } = useTheme();
  const taskStatus = useTaskStatus();
  const habitToggle = useHabitToggle();
  const workoutDone = useWorkoutDone();
  const sport = useSportSessionT();

  const visible = data.tasks.filter((task) => task.status !== "SKIPPED");
  const habitsDone = data.habits.filter((habit) => habit.done).length;
  const empty =
    visible.length + data.overdue.length + data.habits.length === 0 &&
    !data.workout;

  const toggleTask = (task: HomeTask) =>
    taskStatus.mutate({
      id: task.id,
      status: task.status === "DONE" ? "TODO" : "DONE",
    });
  const momentLabel = (moment: Moment | null) =>
    moment && moment !== "ANYTIME" ? t.moments[moment] : null;
  const dayLabel = (day: string) =>
    new Date(`${day}T12:00:00`).toLocaleDateString(deviceLocale, {
      day: "2-digit",
      month: "2-digit",
    });

  const taskRow = (task: HomeTask, day?: string) => ({
    key: task.id,
    done: task.status === "DONE",
    label: [
      fmt(task.status === "DONE" ? t.brief.markTodo : t.brief.markDone, {
        title: task.title,
      }),
      day ? t.brief.overdue : null,
    ]
      .filter(Boolean)
      .join(" · "),
    onToggle: () => toggleTask(task),
    content: (
      <>
        <ItemText title={task.title} done={task.status === "DONE"} />
        {day || task.time ? (
          <TimePill when={day ? dayLabel(day) : task.time} overdue={!!day} />
        ) : null}
      </>
    ),
  });

  const workout = data.workout;

  return (
    <Animated.View layout={LinearTransition}>
      <View className="flex-row items-center gap-2.5 px-1 pb-2">
        <Text className="font-display text-xl tracking-tight text-fg">
          {t.brief.today}
        </Text>
        {empty ? null : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tc.tabs.dump}
            hitSlop={8}
            onPress={() => router.push("/dump")}
            className="ml-auto active:opacity-70"
          >
            <BlobAction tone="entity" icon={PlusIcon} />
          </Pressable>
        )}
      </View>

      <LinkedBlocks>
        {[
          empty ? (
            // Rien de prévu : un tap ouvre le dump, on dit ce qu'on prévoit.
            <Pressable
              key="free"
              accessibilityRole="button"
              onPress={() => router.push("/dump")}
              className="flex-row items-center justify-between gap-3 rounded-4xl border border-fg/12 py-2 pl-5 pr-3 active:opacity-70"
            >
              <Text className="flex-1 text-sm text-muted">
                {t.brief.freeDayHint}
              </Text>
              <BlobAction tone="entity" icon={PlusIcon} />
            </Pressable>
          ) : null,

          visible.length + data.overdue.length > 0 ? (
            <HomeBlock
              key="tasks"
              tone="entity"
              icon={ListIcon}
              title={t.brief.todo}
              complete={
                data.overdue.length === 0 &&
                visible.every((task) => task.status === "DONE")
              }
            >
              <CheckChain
                rows={[
                  ...data.overdue.map((task) => taskRow(task, task.day)),
                  ...visible.map((task) => taskRow(task)),
                ]}
              />
            </HomeBlock>
          ) : null,

          workout ? (
            <HomeBlock
              key="workout"
              tone="sport"
              icon={DumbbellIcon}
              title={t.sport.label}
              complete={workout.done}
              aside={
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={`${sport.see} : ${workout.title}`}
                  hitSlop={12}
                  onPress={() =>
                    router.push({
                      pathname: "/sport/session",
                      params: { id: workout.id },
                    } as Href)
                  }
                  className="flex-row items-center gap-1.5 active:opacity-60"
                >
                  <Text className="font-medium text-sm text-sport">
                    {sport.see}
                  </Text>
                  <ArrowRightIcon size={14} color={colors.sport} />
                </Pressable>
              }
            >
              <CheckChain
                color={colors.sport}
                rows={[
                  {
                    key: workout.id,
                    done: workout.done,
                    label: fmt(
                      workout.done ? t.brief.markTodo : t.brief.markDone,
                      { title: workout.title },
                    ),
                    onToggle: () =>
                      workoutDone.mutate({
                        id: workout.id,
                        done: !workout.done,
                      }),
                    content: (
                      <ItemText
                        title={workout.title}
                        done={workout.done}
                        detail={[
                          momentLabel(workout.moment),
                          workout.durationMin
                            ? fmt(t.sport.minutes, {
                                count: workout.durationMin,
                              })
                            : null,
                        ]}
                      />
                    ),
                  },
                ]}
              />
            </HomeBlock>
          ) : null,

          data.habits.length > 0 ? (
            <HomeBlock
              key="habits"
              tone="routine"
              icon={RepeatIcon}
              title={t.brief.habits}
              complete={habitsDone === data.habits.length}
              aside={
                <Text className="text-sm text-muted">
                  {fmt(t.brief.todayCount, {
                    done: habitsDone,
                    total: data.habits.length,
                  })}
                </Text>
              }
            >
              <CheckChain
                color={colors.routine}
                rows={data.habits.map((habit) => ({
                  key: habit.id,
                  done: habit.done,
                  label: fmt(habit.done ? t.brief.markTodo : t.brief.markDone, {
                    title: habit.name,
                  }),
                  onToggle: () =>
                    habitToggle.mutate({ id: habit.id, done: !habit.done }),
                  content: (
                    <ItemText
                      title={habit.name}
                      detail={[momentLabel(habit.moment)]}
                      done={habit.done}
                    />
                  ),
                }))}
              />
            </HomeBlock>
          ) : null,
        ]}
      </LinkedBlocks>
    </Animated.View>
  );
}
