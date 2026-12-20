import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { deviceLocale } from "@/i18n";
import { useRoutinesT } from "@/i18n/routines-messages";
import { useRoutinesOwnT } from "@/i18n/routines-own-messages";
import { rpcOk } from "@/lib/rpc";
import { formatDay } from "@/modules/life";
import { HabitSheet } from "@/modules/routines/habit-sheet";
import {
  describeFrequency,
  fmt,
  toInput,
  useCheckDay,
  useHabit,
  useRoutinesMutation,
  type DayStatus,
  type HabitStatus,
  type HabitView,
} from "@/modules/routines/model";
import { useTheme } from "@/theme/theme";
import { DoneBar } from "@/ui/done-bar";
import { Hero } from "@/ui/hero";
import { PencilIcon, RepeatIcon } from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";
import { LoadError } from "@/ui/load-error";
import { Page } from "@/ui/page";
import { Skeleton, SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";
import { WeekThread, type WeekDay } from "@/ui/week-thread";

const BEAD: Record<DayStatus, WeekDay["state"]> = {
  done: "done",
  joker: "bridge",
  missed: "missed",
  off: "rest",
  pending: "next",
};

const dayName = (day: string, weekday: "narrow" | "long") =>
  new Intl.DateTimeFormat(deviceLocale, { weekday, timeZone: "UTC" }).format(
    new Date(`${day}T12:00:00Z`),
  );

/** Fiche d'une habitude : ce que c'est, les 7 derniers jours (à toucher), « C'est fait ». */
export default function HabitScreen() {
  const t = useRoutinesT();
  const own = useRoutinesOwnT();
  const { colors } = useTheme();
  const { habitId } = useLocalSearchParams<{ habitId: string }>();
  const { data, isPending, refetch, isRefetching } = useHabit(habitId);
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const check = useCheckDay(habitId);
  const status = useRoutinesMutation((next: HabitStatus) =>
    rpcOk("routines", "setHabitStatus", habitId, next),
  );
  const habit = data?.habit;
  const away = habit?.pausedUntil ?? null;
  const active = habit?.status === "ACTIVE" && !away;

  return (
    <Page
      backLabel={t.detail.back}
      refreshing={isRefetching && !check.isPending}
      onRefresh={() => void refetch()}
      aside={
        habit && habit.status !== "ARCHIVED" ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.detail.edit}
            hitSlop={6}
            onPress={() => setEditing(true)}
            className="size-11 items-center justify-center rounded-full border border-fg/8 bg-surface active:opacity-60"
          >
            <PencilIcon size={18} color={colors.fg} />
          </Pressable>
        ) : null
      }
      footer={
        !habit || !data ? null : !active ? (
          <LiquidButton
            label={t.detail.resume}
            loading={status.isPending}
            onPress={() => status.mutate("ACTIVE")}
          />
        ) : habit.dueToday || habit.doneToday ? (
          <DoneBar
            done={habit.doneToday}
            color={colors.routine}
            action={own.did}
            doneLabel={own.done}
            undoLabel={own.undo}
            error={check.isError || status.isError ? own.error : null}
            onToggle={(done) => check.mutate({ day: data.today, done })}
          />
        ) : null
      }
    >
      {!isPending && (!habit || !data) ? (
        <LoadError onRetry={() => void refetch()} />
      ) : !habit || !data ? (
        <>
          <Skeleton width="70%" height={36} />
          <SkeletonCard lines={3} />
        </>
      ) : (
        <Animated.View entering={FadeInDown.duration(300)} className="gap-6">
          <Hero
            tone="routine"
            icon={RepeatIcon}
            title={habit.name}
            body={[
              active
                ? describeFrequency(habit, t)
                : away
                  ? fmt(own.pausedUntil, { date: formatDay(away) })
                  : habit.status === "PAUSED"
                    ? t.paused
                    : t.detail.archived,
              active && habit.moment ? t.moments[habit.moment] : null,
              active && habit.targetMinutes
                ? fmt(t.minutes, { count: habit.targetMinutes })
                : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          />

          {active ? (
            <>
              <LastDays
                habit={habit}
                today={data.today}
                onToggle={(day, done) => check.mutate({ day, done })}
              />
              <View className="flex-row justify-center gap-8">
                <Quiet
                  label={t.detail.pause}
                  disabled={status.isPending}
                  onPress={() => status.mutate("PAUSED")}
                />
                <Quiet
                  label={confirm ? own.confirm : t.detail.archive}
                  danger={confirm}
                  disabled={status.isPending}
                  onPress={() =>
                    confirm
                      ? status.mutate("ARCHIVED", {
                          onSuccess: () => router.back(),
                        })
                      : setConfirm(true)
                  }
                />
              </View>
            </>
          ) : null}

          <HabitSheet
            open={editing}
            onClose={() => setEditing(false)}
            habitId={habit.id}
            initial={toInput(habit)}
            aspirations={data.aspirations}
          />
        </Animated.View>
      )}
    </Page>
  );
}

/** La série en titre, et les 7 derniers jours sur le fil : toucher un jour le coche ou l'annule. */
function LastDays({
  habit,
  today,
  onToggle,
}: {
  habit: HabitView;
  today: string;
  onToggle: (day: string, done: boolean) => void;
}) {
  const t = useRoutinesT();
  const own = useRoutinesOwnT();
  const { colors } = useTheme();
  const { current, best, unit } = habit.streak;
  const days = habit.calendar.slice(-7);
  return (
    <ToneBlock
      tone="routine"
      icon={RepeatIcon}
      title={
        current > 0
          ? fmt(unit === "weeks" ? t.streakWeeks : t.streakDays, {
              count: current,
            })
          : own.week
      }
      aside={
        best > current ? (
          <Text className="text-sm text-muted">
            {fmt(own.record, { count: best })}
          </Text>
        ) : null
      }
    >
      <WeekThread
        color={colors.routine}
        days={days.map(({ day, status }) => ({
          key: day,
          letter: dayName(day, "narrow"),
          accessibilityLabel: `${dayName(day, "long")} : ${own.day[status]}`,
          state: BEAD[status],
          today: day === today,
        }))}
        onPress={(day) => {
          if (day < habit.startDay) return;
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onToggle(day, days.find((d) => d.day === day)?.status !== "done");
        }}
      />
      {habit.startDay < today ? (
        <Text className="text-center text-sm text-muted">{own.fix}</Text>
      ) : null}
    </ToneBlock>
  );
}

/** Action rare, en simple texte. */
function Quiet({
  label,
  danger = false,
  disabled,
  onPress,
}: {
  label: string;
  danger?: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      className="px-2 py-2 active:opacity-60"
    >
      <Text
        className={`text-sm font-semibold ${danger ? "text-danger" : "text-muted"}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
