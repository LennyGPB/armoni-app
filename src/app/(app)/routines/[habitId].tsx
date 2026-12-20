import { ThreadList } from "@/ui/thread-list";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { deviceLocale } from "@/i18n";
import { useRoutinesT } from "@/i18n/routines-messages";
import { rpcOk } from "@/lib/rpc";
import { HabitSheet } from "@/modules/routines/habit-sheet";
import { Drop, Stat } from "@/modules/routines/liquid-parts";
import {
  describeFrequency,
  fmt,
  toInput,
  useHabit,
  useRoutinesMutation,
  type DayStatus,
  type HabitStatus,
  type HabitView,
} from "@/modules/routines/model";
import { aspirationLabel } from "@/onboarding/aspiration";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { Pill } from "@/ui/pill";
import { ListIcon, RepeatIcon } from "@/ui/icons";
import { LoadError } from "@/ui/load-error";
import { Page } from "@/ui/page";
import { Skeleton, SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

function describe(
  habit: HabitView,
  t: ReturnType<typeof useRoutinesT>,
): string {
  return [
    describeFrequency(habit, t),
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
  const undo = useRoutinesMutation((day: string) =>
    rpcOk("routines", "toggleHabitCheck", { habitId, done: false, day }),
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
      {!isPending && (!habit || !data) ? (
        <LoadError onRetry={() => void refetch()} />
      ) : !habit || !data ? (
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
                  {fmt(t.detail.linkedTo, {
                    aspiration: aspirationLabel(habit.aspiration),
                  })}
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
              <Stat key={stat.label} {...stat} color={colors.routine} />
            ))}
          </View>

          <ToneBlock tone="routine" icon={RepeatIcon} title={t.detail.calendar}>
            <Calendar days={habit.calendar} />
            <View className="flex-row flex-wrap gap-4">
              {(["done", "joker", "missed"] as const).map((key) => (
                <View key={key} className="flex-row items-center gap-1.5">
                  <Drop
                    color={key === "missed" ? `${colors.fg}1a` : colors.routine}
                    outline={key === "joker"}
                  />
                  <Text className="text-xs text-muted">{t.legend[key]}</Text>
                </View>
              ))}
            </View>
          </ToneBlock>

          <View className="flex-row flex-wrap gap-2">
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

          <ToneBlock tone="routine" icon={ListIcon} title={t.detail.history}>
            {data.checks.length === 0 ? (
              <Text className="text-sm text-muted">{t.detail.noHistory}</Text>
            ) : (
              <ThreadList
                color={colors.routine}
                items={data.checks.map((check) => ({
                  key: check.day,
                  content: (
                    <View className="flex-row items-baseline gap-3">
                      <Text
                        className="flex-1 text-base text-fg"
                        numberOfLines={1}
                      >
                        {capitalize(
                          new Intl.DateTimeFormat(deviceLocale, {
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                            timeZone: "UTC",
                          }).format(new Date(`${check.day}T12:00:00Z`)),
                        )}
                      </Text>
                      <Text className="text-xs text-muted">
                        {t.detail.source[
                          check.source as keyof typeof t.detail.source
                        ] ?? ""}
                      </Text>
                    </View>
                  ),
                  aside: (
                    <Pressable
                      accessibilityRole="button"
                      hitSlop={6}
                      disabled={undo.isPending}
                      onPress={() => undo.mutate(check.day)}
                      className="active:opacity-60"
                    >
                      <Text className="font-medium text-sm text-soft">
                        {t.detail.undo}
                      </Text>
                    </Pressable>
                  ),
                }))}
              />
            )}
          </ToneBlock>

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

/** Une journée du calendrier, en goutte (pleine, contour, vide, à peine visible, pointillé). */
function Dot({ status, size = 10 }: { status: DayStatus; size?: number }) {
  const { colors } = useTheme();
  const r = size / 2;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderTopLeftRadius: r,
        borderBottomLeftRadius: r,
        borderBottomRightRadius: r,
        transform: [{ rotate: "45deg" }],
        backgroundColor:
          status === "done"
            ? colors.routine
            : status === "missed"
              ? `${colors.fg}1a`
              : status === "off"
                ? `${colors.fg}0a`
                : undefined,
        borderWidth: status === "joker" ? 2 : status === "pending" ? 1 : 0,
        borderStyle: status === "pending" ? "dashed" : "solid",
        borderColor: colors.routine,
      }}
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

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);
