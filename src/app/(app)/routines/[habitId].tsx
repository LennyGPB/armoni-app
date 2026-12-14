import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { deviceLocale } from "@/i18n";
import { useRoutinesT } from "@/i18n/routines-messages";
import { rpcOk } from "@/lib/rpc";
import { HabitSheet } from "@/modules/routines/habit-sheet";
import {
  fmt,
  toInput,
  useHabit,
  useRoutinesMutation,
  weekdayShort,
  type DayStatus,
  type HabitStatus,
  type HabitView,
} from "@/modules/routines/model";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { Pill } from "@/ui/check-row";
import { RepeatIcon } from "@/ui/icons";
import { Page } from "@/ui/page";
import { Skeleton, SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

function describe(
  habit: HabitView,
  t: ReturnType<typeof useRoutinesT>,
): string {
  const frequency =
    habit.frequency === "WEEKLY"
      ? fmt(t.frequencyWeekly, { count: habit.timesPerWeek ?? 1 })
      : habit.frequency === "WEEKDAYS"
        ? fmt(t.frequencyWeekdays, {
            days: habit.weekdays.map(weekdayShort).join(", "),
          })
        : t.frequencyDaily;
  return [
    frequency,
    habit.moment ? t.moments[habit.moment] : null,
    habit.targetMinutes ? fmt(t.minutes, { count: habit.targetMinutes }) : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Fiche d'une habitude : série, chiffres, 3 mois en calendrier, historique, actions. */
export default function HabitScreen() {
  const t = useRoutinesT();
  const { colors } = useTheme();
  const { habitId } = useLocalSearchParams<{ habitId: string }>();
  const { data, isPending, refetch, isRefetching } = useHabit(habitId);
  const [editing, setEditing] = useState(false);
  const status = useRoutinesMutation((next: HabitStatus) =>
    rpcOk("routines", "setHabitStatus", habitId, next),
  );
  const habit = data?.habit;

  return (
    <Page
      backLabel={t.detail.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
      aside={
        habit && habit.status !== "ACTIVE" ? (
          <Pill
            label={habit.status === "PAUSED" ? t.paused : t.detail.archived}
          />
        ) : null
      }
    >
      {isPending || !habit || !data ? (
        <>
          <Skeleton width="70%" height={36} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={4} />
        </>
      ) : (
        <Animated.View entering={FadeInDown.duration(300)} className="gap-6">
          <View className="gap-2">
            <Text className="font-display text-[32px] leading-10 tracking-tight text-fg">
              {habit.name}
            </Text>
            <Text className="text-base text-soft">{describe(habit, t)}</Text>
            <Text
              className="font-display text-lg"
              style={{ color: colors.routine }}
            >
              {fmt(
                habit.streak.unit === "weeks" ? t.streakWeeks : t.streakDays,
                {
                  count: habit.streak.current,
                },
              )}
            </Text>
            {habit.aspiration ? (
              <View className="self-start rounded-full bg-routine/12 px-3 py-1">
                <Text
                  className="text-sm font-medium"
                  style={{ color: colors.routine }}
                >
                  {fmt(t.detail.linkedTo, { aspiration: habit.aspiration })}
                </Text>
              </View>
            ) : null}
          </View>

          <View className="flex-row gap-2">
            {[
              { value: String(habit.streak.best), label: t.detail.best },
              {
                value: `${Math.round(habit.regularity * 100)} %`,
                label: t.detail.regularity,
              },
              {
                value: String(habit.streak.jokersLeft),
                label: t.detail.jokers,
              },
            ].map((stat) => (
              <View
                key={stat.label}
                className="flex-1 items-center gap-1 rounded-3xl border border-fg/12 px-2 py-4"
              >
                <Text className="font-display text-2xl text-fg">
                  {stat.value}
                </Text>
                <Text className="text-center text-xs text-muted">
                  {stat.label}
                </Text>
              </View>
            ))}
          </View>

          <ToneBlock tone="routine" icon={RepeatIcon} title={t.detail.calendar}>
            <Calendar days={habit.calendar} />
            <View className="flex-row flex-wrap gap-4">
              {(["done", "joker", "missed"] as const).map((key) => (
                <View key={key} className="flex-row items-center gap-1.5">
                  <Dot status={key} />
                  <Text className="text-xs text-muted">{t.legend[key]}</Text>
                </View>
              ))}
            </View>
          </ToneBlock>

          <View className="gap-2">
            {habit.status !== "ARCHIVED" ? (
              <Button
                label={t.detail.edit}
                variant="secondary"
                onPress={() => setEditing(true)}
              />
            ) : null}
            <Button
              label={
                habit.status === "ACTIVE" ? t.detail.pause : t.detail.resume
              }
              variant="secondary"
              loading={status.isPending && status.variables !== "ARCHIVED"}
              onPress={() =>
                status.mutate(habit.status === "ACTIVE" ? "PAUSED" : "ACTIVE")
              }
            />
            {habit.status !== "ARCHIVED" ? (
              <Button
                label={t.detail.archive}
                variant="ghost"
                loading={status.isPending && status.variables === "ARCHIVED"}
                onPress={() =>
                  status.mutate("ARCHIVED", { onSuccess: () => router.back() })
                }
              />
            ) : null}
          </View>

          <View className="gap-3">
            <Text className="text-sm font-semibold text-muted">
              {t.detail.history}
            </Text>
            {data.checks.length === 0 ? (
              <Text className="text-base text-muted">{t.detail.noHistory}</Text>
            ) : (
              data.checks.map((check) => (
                <View
                  key={check.day}
                  className="flex-row items-center justify-between py-1"
                >
                  <Text className="text-base text-fg">
                    {new Intl.DateTimeFormat(deviceLocale, {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      timeZone: "UTC",
                    }).format(new Date(`${check.day}T12:00:00Z`))}
                  </Text>
                  <Text className="text-sm text-muted">
                    {t.detail.source[
                      check.source as keyof typeof t.detail.source
                    ] ?? ""}
                  </Text>
                </View>
              ))
            )}
          </View>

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

function Dot({ status, size = 10 }: { status: DayStatus; size?: number }) {
  const { colors } = useTheme();
  const filled = status === "done";
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: filled ? colors.routine : undefined,
        borderWidth: status === "joker" ? 2 : 0,
        borderColor: colors.routine,
        opacity: status === "off" ? 0.25 : 1,
      }}
      className={
        status === "missed" || status === "pending" || status === "off"
          ? "bg-fg/10"
          : ""
      }
    />
  );
}

/** 13 semaines en colonnes (lundi en haut), comme un calendrier de contributions. */
function Calendar({ days }: { days: { day: string; status: DayStatus }[] }) {
  if (days.length === 0) return null;
  // Lundi = 0 : on complète la première colonne avec des cases vides.
  const first = (new Date(`${days[0].day}T12:00:00Z`).getUTCDay() + 6) % 7;
  const cells: ({ day: string; status: DayStatus } | null)[] = [
    ...Array.from({ length: first }, () => null),
    ...days,
  ];
  const columns: (typeof cells)[] = [];
  for (let i = 0; i < cells.length; i += 7) columns.push(cells.slice(i, i + 7));
  return (
    <View className="flex-row justify-between">
      {columns.map((column, i) => (
        <View key={i} className="gap-1.5">
          {column.map((cell, j) =>
            cell ? (
              <Dot key={cell.day} status={cell.status} size={14} />
            ) : (
              <View key={`empty-${j}`} style={{ width: 14, height: 14 }} />
            ),
          )}
        </View>
      ))}
    </View>
  );
}
