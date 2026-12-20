import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { BackHandler, Pressable, Text, View } from "react-native";
import Animated, { FadeIn, FadeInRight } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useSportSessionT } from "@/i18n/sport-session-messages";
import { useSportT } from "@/i18n/sport-messages";
import { rpc } from "@/lib/rpc";
import { LiquidTube } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { BubbleIcon } from "@/ui/bubble-icon";
import { GlassSheet } from "@/ui/glass-sheet";
import { LiquidButton } from "@/ui/liquid-button";
import {
  ArrowLeftIcon,
  CheckIcon,
  CloseIcon,
  LeafIcon,
  MinusIcon,
  PlusIcon,
} from "@/ui/icons";

import {
  fmt,
  target,
  unitKey,
  useSportMutation,
  type SaveWorkoutResult,
  type TodaySession,
  type WorkoutRecap,
} from "./model";
import { bottomSpace } from "@/ui/bottom-space";

type SetState = {
  done: boolean;
  reps: number | null;
  weightKg: number | null;
  durationSec: number | null;
};
type Field = "reps" | "weightKg" | "durationSec";

/** Heure courante (appelée seulement dans les gestionnaires et le minuteur). */
const clockNow = () => Date.now();

const STEP: Record<Field, number> = { reps: 1, weightKg: 2.5, durationSec: 5 };

/**
 * Séance en cours : un exercice à la fois, un rond par série (un tap = série faite, puis
 * repos minuté), réglage de ce qui est réellement fait, puis récapitulatif.
 */
export function SessionRunner({ session }: { session: TodaySession }) {
  const t = useSportT();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [startedAt] = useState(() => clockNow());
  const [index, setIndex] = useState(0);
  const [sets, setSets] = useState<SetState[][]>(() =>
    session.exercises.map((e) =>
      Array.from({ length: e.sets }, () => ({
        done: false,
        reps: e.reps,
        weightKg: e.weightKg,
        durationSec: e.durationSec,
      })),
    ),
  );
  const [restUntil, setRestUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => clockNow());
  const [recap, setRecap] = useState<
    (WorkoutRecap & { durationMin: number }) | null
  >(null);
  const own = useSportSessionT();
  const [leaving, setLeaving] = useState(false);
  const save = useSportMutation((input: Parameters<typeof buildInput>[0]) =>
    rpc<SaveWorkoutResult>("sport", "saveWorkoutAction", buildInput(input)),
  );

  // Minuteur de repos.
  useEffect(() => {
    if (restUntil === null) return;
    const timer = setInterval(() => {
      const current = clockNow();
      setNow(current);
      if (current >= restUntil) {
        setRestUntil(null);
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }
    }, 250);
    return () => clearInterval(timer);
  }, [restUntil]);

  const exercise = session.exercises[index];
  const current = sets[index];
  const all = sets.flat();
  const doneCount = all.filter((s) => s.done).length;
  const nextSet = current.findIndex((s) => !s.done);
  const editing = current[nextSet === -1 ? current.length - 1 : nextSet];
  const last = index === session.exercises.length - 1;
  const fields: Field[] =
    exercise.reps !== null
      ? exercise.weightKg !== null || exercise.kind === "strength"
        ? ["reps", "weightKg"]
        : ["reps"]
      : ["durationSec"];

  // Des séries faites et rien d'enregistré : on demande avant de quitter.
  const unsaved = doneCount > 0 && !recap;
  function leave() {
    if (unsaved) setLeaving(true);
    else router.back();
  }
  useEffect(() => {
    if (!unsaved) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setLeaving(true);
      return true;
    });
    return () => sub.remove();
  }, [unsaved]);

  function toggleSet(setIndex: number) {
    const wasDone = current[setIndex].done;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSets((list) =>
      list.map((row, i) =>
        i === index
          ? row.map((s, j) => (j === setIndex ? { ...s, done: !wasDone } : s))
          : row,
      ),
    );
    if (!wasDone && exercise.restSec > 0) {
      const time = clockNow();
      setNow(time);
      setRestUntil(time + exercise.restSec * 1000);
    }
  }

  // Ajuste la prochaine série (et les suivantes).
  function adjust(field: Field, delta: number) {
    const from = nextSet === -1 ? current.length - 1 : nextSet;
    void Haptics.selectionAsync();
    setSets((list) =>
      list.map((row, i) =>
        i === index
          ? row.map((s, j) =>
              j >= from
                ? {
                    ...s,
                    [field]: Math.max(
                      0,
                      Math.round(((s[field] ?? 0) + delta) * 2) / 2,
                    ),
                  }
                : s,
            )
          : row,
      ),
    );
  }

  function finish() {
    const durationMin = Math.max(
      1,
      Math.round((clockNow() - startedAt) / 60000),
    );
    save.mutate(
      { session, sets, durationMin },
      {
        onSuccess: (result) => {
          if (result.ok) {
            void Haptics.notificationAsync(
              Haptics.NotificationFeedbackType.Success,
            );
            setRecap({ ...result, durationMin });
          }
        },
      },
    );
  }

  if (recap)
    return (
      <Animated.View
        entering={FadeIn.duration(300)}
        className="flex-1 items-center gap-8 px-5"
        style={{
          paddingTop: insets.top + 48,
          paddingBottom: bottomSpace(insets.bottom),
        }}
      >
        <BubbleIcon tone="sport" icon={CheckIcon} size={128} lively />
        <Text className="font-display text-3xl text-fg">
          {t.session.recapTitle}
        </Text>
        <View className="w-full flex-row gap-3">
          <Stat
            value={`${recap.durationMin} min`}
            label={t.session.recapDuration}
          />
          <Stat value={String(recap.setsDone)} label={t.session.recapSets} />
        </View>
        <View className="w-full gap-2">
          {recap.records.length > 0 ? (
            recap.records.map((record) => (
              <Text
                key={record.exerciseKey}
                className="rounded-2xl bg-sport/12 px-4 py-3 text-base font-medium text-fg"
              >
                {fmt(t.session.recapRecord, {
                  name: record.exerciseName,
                  value: fmt(t.progress.unit[unitKey(record.kind)], {
                    value: record.value,
                  }),
                })}
              </Text>
            ))
          ) : (
            <Text className="text-center text-base text-soft">
              {t.session.recapNone}
            </Text>
          )}
          {recap.progressed.length > 0 ? (
            <Text className="text-center text-sm text-muted">
              {`${t.session.recapProgressed} : ${recap.progressed.join(", ")}`}
            </Text>
          ) : null}
        </View>
        <View className="mt-auto w-full">
          <LiquidButton label={t.session.back} onPress={() => router.back()} />
        </View>
      </Animated.View>
    );

  const restLeft =
    restUntil !== null ? Math.max(0, Math.ceil((restUntil - now) / 1000)) : 0;

  return (
    <View
      className="flex-1 gap-6 px-5"
      style={{
        paddingTop: insets.top + 8,
        paddingBottom: bottomSpace(insets.bottom),
      }}
    >
      <GlassSheet open={leaving} onClose={() => setLeaving(false)}>
        <View className="gap-1">
          <Text className="font-display text-2xl text-fg">
            {own.leaveTitle}
          </Text>
          <Text className="text-base text-soft">{own.leaveHint}</Text>
        </View>
        <View className="gap-3">
          <Button
            variant="secondary"
            label={own.leave}
            onPress={() => {
              setLeaving(false);
              router.back();
            }}
          />
          <LiquidButton
            label={own.keepGoing}
            onPress={() => setLeaving(false)}
          />
        </View>
      </GlassSheet>
      {/* En-tête : quitter, progression de la séance. */}
      <View className="flex-row items-center gap-4">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.session.close}
          hitSlop={10}
          onPress={leave}
          className="size-11 items-center justify-center rounded-full bg-fg/6"
        >
          <CloseIcon color={colors.fg} />
        </Pressable>
        <View className="flex-1">
          <LiquidTube
            percent={(doneCount / Math.max(1, all.length)) * 100}
            color={colors.sport}
            label={fmt(t.session.of, {
              current: index + 1,
              total: session.exercises.length,
            })}
          />
        </View>
      </View>

      <Animated.View
        key={index}
        entering={FadeInRight.duration(250)}
        className="gap-2"
      >
        <Text className="text-xs font-semibold uppercase tracking-widest text-sport">
          {fmt(t.session.of, {
            current: index + 1,
            total: session.exercises.length,
          })}
        </Text>
        <Text className="font-display text-[32px] leading-10 text-fg">
          {exercise.name}
        </Text>
        <Text className="font-display text-xl text-soft">
          {target(exercise)}
        </Text>
        {exercise.description ? (
          <Text className="text-sm leading-5 text-muted">
            {exercise.description}
          </Text>
        ) : null}
      </Animated.View>

      {/* Séries : un gros rond par série. */}
      <View className="flex-row flex-wrap gap-3">
        {current.map((set, i) => (
          <Pressable
            key={i}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: set.done }}
            accessibilityLabel={fmt(
              set.done ? t.session.setDone : t.session.set,
              {
                index: i + 1,
              },
            )}
            onPress={() => toggleSet(i)}
            className={`size-[72px] items-center justify-center ${set.done ? "bg-sport" : "border-2 border-sport/40 bg-surface"}`}
            style={{
              borderTopLeftRadius: 38,
              borderTopRightRadius: 31,
              borderBottomRightRadius: 36,
              borderBottomLeftRadius: 33,
            }}
          >
            {set.done ? (
              <CheckIcon size={28} color="#ffffff" strokeWidth={3} />
            ) : (
              <Text className="font-display text-xl text-fg">{i + 1}</Text>
            )}
          </Pressable>
        ))}
      </View>

      {/* Réglage de la prochaine série : ce qui est réellement fait. */}
      <View className="flex-row gap-3">
        {fields.map((field) => (
          <View
            key={field}
            className="flex-1 gap-2 rounded-3xl border border-fg/12 p-3"
          >
            <Text className="text-center text-xs text-muted">
              {field === "reps"
                ? t.session.reps
                : field === "weightKg"
                  ? t.session.weight
                  : t.session.duration}
            </Text>
            <View className="flex-row items-center justify-between">
              <RoundButton
                label={t.session.less}
                onPress={() => adjust(field, -STEP[field])}
              >
                <MinusIcon size={18} color={colors.fg} />
              </RoundButton>
              <Text className="font-display text-2xl text-fg">
                {editing?.[field] ?? 0}
              </Text>
              <RoundButton
                label={t.session.more}
                onPress={() => adjust(field, STEP[field])}
              >
                <PlusIcon size={18} color={colors.fg} />
              </RoundButton>
            </View>
          </View>
        ))}
      </View>

      {save.isError || save.data?.ok === false ? (
        <Text
          accessibilityRole="alert"
          className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {t.session.error}
        </Text>
      ) : null}

      <View className="mt-auto flex-row items-center gap-3">
        <RoundButton
          label={t.session.previous}
          disabled={index === 0}
          onPress={() => setIndex(index - 1)}
          big
        >
          <ArrowLeftIcon color={colors.fg} />
        </RoundButton>
        {last ? (
          <View className="flex-1">
            <LiquidButton
              label={save.isPending ? t.session.saving : t.session.finish}
              loading={save.isPending}
              disabled={doneCount === 0}
              onPress={finish}
            />
          </View>
        ) : (
          <Button
            label={t.session.next}
            variant="secondary"
            onPress={() => setIndex(index + 1)}
            className="flex-1"
          />
        )}
      </View>

      {/* Repos : grand compte à rebours. */}
      {restUntil !== null ? (
        <Animated.View
          entering={FadeIn.duration(200)}
          accessibilityLiveRegion="polite"
          className="absolute inset-0 items-center justify-center gap-8 bg-bg/95 px-8"
        >
          <BubbleIcon tone="sport" icon={LeafIcon} size={128} lively />
          <Text className="text-xs font-semibold uppercase tracking-widest text-muted">
            {t.session.rest}
          </Text>
          <Text className="font-display text-7xl text-fg">
            {fmt(t.session.restLeft, { seconds: restLeft })}
          </Text>
          <View className="w-full max-w-xs">
            <LiquidTube
              percent={(restLeft / Math.max(1, exercise.restSec)) * 100}
              color={colors.sport}
              label={t.session.rest}
            />
          </View>
          <Button
            label={t.session.skipRest}
            variant="secondary"
            onPress={() => setRestUntil(null)}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

function buildInput({
  session,
  sets,
  durationMin,
}: {
  session: TodaySession;
  sets: SetState[][];
  durationMin: number;
}) {
  return {
    planSessionId: session.id,
    title: session.title,
    durationMin,
    light: session.light,
    sets: session.exercises.flatMap((e, i) =>
      sets[i]
        .filter((s) => s.done)
        .map((s) => ({
          name: e.name,
          reps: s.reps,
          weightKg: s.weightKg,
          durationSec: s.durationSec,
        })),
    ),
  };
}

function RoundButton({
  label,
  onPress,
  disabled,
  big,
  children,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  big?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`${big ? "size-14" : "size-11"} items-center justify-center rounded-full border border-fg/12 bg-surface ${disabled ? "opacity-30" : ""}`}
    >
      {children}
    </Pressable>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View className="flex-1 items-center gap-1 rounded-3xl border border-fg/12 py-4">
      <Text className="font-display text-2xl text-fg">{value}</Text>
      <Text className="text-xs text-muted">{label}</Text>
    </View>
  );
}
