import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { deviceLocale, useT } from "@/i18n";
import { MODULES } from "@/onboarding/model";
import {
  DumbbellIcon,
  ListIcon,
  PlusIcon,
  RepeatIcon,
  type IconComponent,
} from "@/ui/icons";

import {
  BlobAction,
  BlobCheck,
  HomeBlock,
  LinkedBlocks,
  usePop,
  type BlobTone,
} from "./blob";
import {
  fmt,
  useHabitToggle,
  useHomeT,
  useTaskStatus,
  type HomeData,
  type HomeTask,
  type Moment,
} from "./model";

/** Lecture (plein) : le pictogramme de la séance à lancer. */
const PlayIcon: IconComponent = ({ size = 22, color }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M9 5.5v13l11-6.5z" fill={color} />
  </Svg>
);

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

/** Ligne cochable : un tap coche (la goutte se remplit), un second décoche. */
function CheckLine({
  tone,
  done,
  label,
  onToggle,
  leading,
  children,
}: {
  tone: BlobTone;
  done: boolean;
  label: string;
  onToggle: () => void;
  leading?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { style, pop } = usePop();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={label}
      onPress={() => {
        pop();
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onToggle();
      }}
      className="flex-row items-center gap-3.5 py-0.5"
    >
      {leading}
      {children}
      <BlobCheck tone={tone} done={done} popStyle={style} />
    </Pressable>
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
 * Programme du jour (comme le web) : « Aujourd'hui » + compteur, puis un bloc par catégorie
 * (tâches avec le retard en tête, séance, habitudes), reliés par un col liquide.
 */
export function DayProgram({ data }: { data: HomeData }) {
  const t = useHomeT();
  const tc = useT();
  const taskStatus = useTaskStatus();
  const habitToggle = useHabitToggle();

  const visible = data.tasks.filter((task) => task.status !== "SKIPPED");
  const habitsDone = data.habits.filter((habit) => habit.done).length;
  const done =
    visible.filter((task) => task.status === "DONE").length + habitsDone;
  const total = visible.length + data.habits.length;

  const toneOf = (task: HomeTask): BlobTone =>
    task.module ? MODULES[task.module].tone : "entity";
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

  const taskLine = (task: HomeTask, day?: string) => (
    <CheckLine
      key={task.id}
      tone={toneOf(task)}
      done={task.status === "DONE"}
      label={[
        fmt(task.status === "DONE" ? t.brief.markTodo : t.brief.markDone, {
          title: task.title,
        }),
        day ? t.brief.overdue : null,
      ]
        .filter(Boolean)
        .join(" · ")}
      onToggle={() => toggleTask(task)}
      leading={
        <TimePill when={day ? dayLabel(day) : task.time} overdue={!!day} />
      }
    >
      <Text
        numberOfLines={2}
        className={`min-w-0 flex-1 text-base leading-snug ${
          task.status === "DONE" ? "text-muted line-through" : "text-fg"
        }`}
      >
        {task.title}
      </Text>
    </CheckLine>
  );

  const workout = data.workout;

  return (
    <Animated.View layout={LinearTransition}>
      <View className="flex-row items-center gap-2.5 px-1 pb-2">
        <Text className="font-display text-xl tracking-tight text-fg">
          {t.brief.today}
        </Text>
        {visible.length > 0 ? (
          <View className="rounded-full bg-accent/12 px-2.5 py-0.5">
            <Text className="font-semibold text-xs text-accent">
              {fmt(t.brief.todayCount, { done, total })}
            </Text>
          </View>
        ) : null}
        {/* Journée déjà remplie : « + » pour ajouter (sinon la ligne « journée libre » l'a déjà). */}
        {visible.length + data.overdue.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tc.tabs.dump}
            hitSlop={8}
            onPress={() => router.push("/dump")}
            className="ml-auto active:opacity-70"
          >
            <BlobAction tone="entity" icon={PlusIcon} />
          </Pressable>
        ) : null}
      </View>

      <LinkedBlocks>
        {[
          visible.length === 0 && data.overdue.length === 0 ? (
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
            >
              <View className="pb-1 pt-1">
                {data.overdue.map((task) => taskLine(task, task.day))}
                {visible.map((task) => taskLine(task))}
              </View>
            </HomeBlock>
          ) : null,

          workout ? (
            <HomeBlock
              key="workout"
              tone="sport"
              icon={DumbbellIcon}
              title={t.sport.label}
            >
              <Pressable
                accessibilityRole="link"
                onPress={() =>
                  router.push(workout.done ? "/sport" : "/sport/session")
                }
                className="flex-row items-center gap-3 py-1 active:opacity-70"
              >
                <ItemText
                  title={workout.title}
                  done={workout.done}
                  detail={[
                    momentLabel(workout.moment),
                    workout.durationMin
                      ? fmt(t.sport.minutes, { count: workout.durationMin })
                      : null,
                  ]}
                />
                {workout.done ? (
                  <BlobCheck tone="sport" done />
                ) : (
                  <BlobAction tone="sport" icon={PlayIcon} />
                )}
              </Pressable>
            </HomeBlock>
          ) : null,

          data.habits.length > 0 ? (
            <HomeBlock
              key="habits"
              tone="routine"
              icon={RepeatIcon}
              title={t.brief.habits}
              aside={
                <Text className="text-sm text-muted">
                  {fmt(t.brief.todayCount, {
                    done: habitsDone,
                    total: data.habits.length,
                  })}
                </Text>
              }
            >
              <View className="pb-1 pt-1">
                {data.habits.map((habit) => (
                  <CheckLine
                    key={habit.id}
                    tone="routine"
                    done={habit.done}
                    label={fmt(
                      habit.done ? t.brief.markTodo : t.brief.markDone,
                      { title: habit.name },
                    )}
                    onToggle={() =>
                      habitToggle.mutate({ id: habit.id, done: !habit.done })
                    }
                  >
                    <ItemText
                      title={habit.name}
                      detail={[momentLabel(habit.moment)]}
                      done={habit.done}
                    />
                  </CheckLine>
                ))}
              </View>
            </HomeBlock>
          ) : null,
        ]}
      </LinkedBlocks>
    </Animated.View>
  );
}
