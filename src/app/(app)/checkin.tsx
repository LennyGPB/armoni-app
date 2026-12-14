import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeInRight,
  LinearTransition,
  ZoomIn,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  fmt,
  HOME_KEY,
  MOODS,
  useHome,
  useHomeT,
  type CheckinStep,
} from "@/home/model";
import { api } from "@/lib/api";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { BareInput, ChipGroup } from "@/ui/chips";
import { Entity } from "@/ui/entity";
import { CheckIcon } from "@/ui/icons";

type TaskOutcome = "done" | "postpone" | "skip";
type HabitOutcome = "done" | "not_today";
type Answers = {
  mood: string;
  energy: number | null;
  reading: { answer: "no" | "little" | "yes"; pages: string } | null;
  workout: boolean | null;
  meal: "COOKED" | "OTHER" | "OUT" | null;
  habits: Record<string, HabitOutcome>;
  tasks: Record<string, TaskOutcome>;
  expenses: string;
  more: string;
};

const EMPTY: Answers = {
  mood: "",
  energy: null,
  reading: null,
  workout: null,
  meal: null,
  habits: {},
  tasks: {},
  expenses: "",
  more: "",
};

/** Petite pilule de choix (une par ligne de tâche ou d'habitude). */
function Choice({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={`rounded-full border px-3.5 py-2 ${selected ? "border-accent bg-accent" : "border-fg/12 bg-surface"}`}
    >
      <Text
        className={`text-sm font-semibold ${selected ? "text-on-accent" : "text-soft"}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Check-in du soir : une question par écran, on avance tout seul après un choix simple.
 * Les dépenses et le texte libre partent ensuite dans le dump (on valide là-bas).
 */
export default function CheckinScreen() {
  const t = useHomeT();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { data } = useHome();
  const steps = data?.checkin.steps ?? [];
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>(EMPTY);
  const [done, setDone] = useState(false);
  const advanceTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const step = steps[index] as CheckinStep | undefined;
  const last = index === steps.length - 1;
  const set = (patch: Partial<Answers>) =>
    setAnswers((prev) => ({ ...prev, ...patch }));

  const save = useMutation({
    mutationFn: () => {
      const reading = steps.find((s) => s.kind === "reading");
      const workout = steps.find((s) => s.kind === "workout");
      const meal = steps.find((s) => s.kind === "meal");
      const pages = Number.parseInt(answers.reading?.pages ?? "", 10);
      return api<{ checkinId: string }>("/checkin", {
        method: "POST",
        body: {
          mood: answers.mood.trim(),
          energy: answers.energy,
          reading:
            reading && answers.reading
              ? {
                  bookId: reading.book.id,
                  answer: answers.reading.answer,
                  pages:
                    answers.reading.answer !== "no" && pages > 0 ? pages : null,
                }
              : null,
          tasks: Object.entries(answers.tasks).map(([id, outcome]) => ({
            id,
            outcome,
          })),
          habits: Object.entries(answers.habits).map(([id, outcome]) => ({
            id,
            outcome,
          })),
          workout:
            workout && answers.workout !== null
              ? {
                  sessionId: workout.session.id,
                  title: workout.session.title,
                  done: answers.workout,
                }
              : null,
          meal:
            meal && answers.meal
              ? { mealId: meal.meal.id, status: answers.meal }
              : null,
        },
      });
    },
    onSuccess: ({ checkinId }) => {
      void queryClient.invalidateQueries({ queryKey: HOME_KEY });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const text = [answers.expenses, answers.more]
        .map((s) => s.trim())
        .filter(Boolean)
        .join("\n");
      if (text) {
        router.replace({
          pathname: "/dump",
          params: { text, checkin: checkinId },
        });
        return;
      }
      setDone(true);
      setTimeout(() => router.back(), 1400);
    },
  });

  function next() {
    clearTimeout(advanceTimer.current);
    if (last) save.mutate();
    else setIndex((i) => i + 1);
  }
  /** Choix simple : on laisse voir la sélection, puis on avance. */
  function autoAdvance() {
    clearTimeout(advanceTimer.current);
    if (!last)
      advanceTimer.current = setTimeout(() => setIndex((i) => i + 1), 280);
  }
  function back() {
    clearTimeout(advanceTimer.current);
    setIndex((i) => Math.max(0, i - 1));
  }

  if (done) {
    return (
      <Animated.View
        entering={FadeIn}
        className="flex-1 items-center justify-center gap-6 bg-bg px-8"
      >
        <Animated.View entering={ZoomIn.springify().damping(12)}>
          <Entity size="lg" lively>
            <CheckIcon
              size={44}
              color="rgba(255,255,255,0.92)"
              strokeWidth={2.4}
            />
          </Entity>
        </Animated.View>
        <Text className="text-center font-display text-2xl text-fg">
          {t.checkin.done}
        </Text>
      </Animated.View>
    );
  }

  // L'humeur est la seule réponse obligatoire.
  const canContinue = step?.kind !== "mood" || answers.mood.trim() !== "";
  const optional = step !== undefined && step.kind !== "mood";

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1 bg-bg"
    >
      <View className="px-6 pt-6">
        <View
          className="h-1.5 overflow-hidden rounded-full bg-fg/8"
          accessibilityLabel={fmt(t.checkin.progress, {
            current: index + 1,
            total: steps.length,
          })}
        >
          <Animated.View
            layout={LinearTransition.duration(300)}
            style={{
              width: `${((index + 1) / Math.max(steps.length, 1)) * 100}%`,
              backgroundColor: colors.accent,
            }}
            className="h-full rounded-full"
          />
        </View>
      </View>

      <ScrollView
        contentContainerClassName="gap-6 px-6 pb-6 pt-8"
        keyboardShouldPersistTaps="handled"
      >
        {step ? (
          <Animated.View
            key={index}
            entering={FadeInRight.duration(260)}
            className="gap-6"
          >
            <StepView
              step={step}
              answers={answers}
              set={set}
              onPicked={autoAdvance}
            />
          </Animated.View>
        ) : null}
        {save.isError ? (
          <Text className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
            {t.checkin.error}
          </Text>
        ) : null}
      </ScrollView>

      <View
        className="flex-row items-center gap-2 px-6 pt-3"
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
      >
        {index > 0 ? (
          <Button label={t.checkin.back} variant="ghost" onPress={back} />
        ) : null}
        <View className="flex-1" />
        {optional && !last ? (
          <Button label={t.checkin.skip} variant="ghost" onPress={next} />
        ) : null}
        <Button
          label={last ? t.checkin.finish : t.checkin.next}
          disabled={!canContinue || !step}
          loading={save.isPending}
          onPress={next}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

function Title({ title, hint }: { title: string; hint?: string }) {
  return (
    <View className="gap-1.5">
      <Text className="font-display text-3xl tracking-tight text-fg">
        {title}
      </Text>
      {hint ? <Text className="text-base text-muted">{hint}</Text> : null}
    </View>
  );
}

function StepView({
  step,
  answers,
  set,
  onPicked,
}: {
  step: CheckinStep;
  answers: Answers;
  set: (patch: Partial<Answers>) => void;
  onPicked: () => void;
}) {
  const t = useHomeT();
  const { colors } = useTheme();

  switch (step.kind) {
    case "mood":
      return (
        <>
          <Title title={t.checkin.mood.title} />
          <ChipGroup
            options={MOODS.map((m) => ({
              value: m,
              label: t.checkin.mood.options[m],
            }))}
            value={answers.mood ? [answers.mood] : []}
            onChange={(v) => {
              set({ mood: v[0] ?? "" });
              if (v[0] && (MOODS as readonly string[]).includes(v[0]))
                onPicked();
            }}
            other={{
              label: t.checkin.mood.other,
              placeholder: t.checkin.mood.otherPlaceholder,
            }}
          />
        </>
      );
    case "energy":
      return (
        <>
          <Title title={t.checkin.energy.title} />
          <View className="gap-3">
            <View className="flex-row items-end justify-between px-2">
              {[1, 2, 3, 4, 5].map((value) => {
                const size = 28 + value * 7;
                const selected = answers.energy === value;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={fmt(t.checkin.energy.value, { value })}
                    hitSlop={6}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      set({ energy: selected ? null : value });
                      if (!selected) onPicked();
                    }}
                    style={{
                      width: size,
                      height: size,
                      backgroundColor: selected ? colors.accent : undefined,
                      opacity: answers.energy === null || selected ? 1 : 0.5,
                    }}
                    className={`rounded-full ${selected ? "" : "bg-accent/20"}`}
                  />
                );
              })}
            </View>
            <View className="flex-row justify-between">
              <Text className="text-sm text-muted">{t.checkin.energy.low}</Text>
              <Text className="text-sm text-muted">
                {t.checkin.energy.high}
              </Text>
            </View>
          </View>
        </>
      );
    case "reading":
      return (
        <>
          <Title title={t.checkin.reading.title} hint={step.book.title} />
          <ChipGroup
            options={(["no", "little", "yes"] as const).map((v) => ({
              value: v,
              label: t.checkin.reading.options[v],
            }))}
            value={answers.reading ? [answers.reading.answer] : []}
            onChange={(v) => {
              const answer = v[0] as "no" | "little" | "yes" | undefined;
              set({
                reading: answer
                  ? { answer, pages: answers.reading?.pages ?? "" }
                  : null,
              });
              if (answer === "no") onPicked();
            }}
          />
          {answers.reading && answers.reading.answer !== "no" ? (
            <Animated.View entering={FadeIn}>
              <BareInput
                accessibilityLabel={t.checkin.reading.pages}
                placeholder={t.checkin.reading.pagesPlaceholder}
                keyboardType="number-pad"
                maxLength={4}
                value={answers.reading.pages}
                onChangeText={(pages) =>
                  set({
                    reading: {
                      ...answers.reading!,
                      pages: pages.replace(/\D/g, ""),
                    },
                  })
                }
              />
            </Animated.View>
          ) : null}
        </>
      );
    case "workout":
      return (
        <>
          <Title
            title={t.workout.title}
            hint={fmt(t.workout.hint, { title: step.session.title })}
          />
          <ChipGroup
            options={[
              { value: "yes", label: t.workout.yes },
              { value: "no", label: t.workout.no },
            ]}
            value={
              answers.workout === null ? [] : [answers.workout ? "yes" : "no"]
            }
            onChange={(v) => {
              set({ workout: v[0] ? v[0] === "yes" : null });
              if (v[0]) onPicked();
            }}
          />
        </>
      );
    case "meal":
      return (
        <>
          <Title
            title={t.meal.title}
            hint={fmt(t.meal.hint, { title: step.meal.title })}
          />
          <ChipGroup
            options={(["COOKED", "OTHER", "OUT"] as const).map((v) => ({
              value: v,
              label: t.meal[v],
            }))}
            value={answers.meal ? [answers.meal] : []}
            onChange={(v) => {
              set({ meal: (v[0] as Answers["meal"]) ?? null });
              if (v[0]) onPicked();
            }}
          />
        </>
      );
    case "habits":
      return (
        <>
          <Title title={t.habits.title} hint={t.habits.hint} />
          <View className="gap-4">
            {step.habits.map((habit) => {
              const outcome = answers.habits[habit.id];
              const pick = (value: HabitOutcome) => {
                const habits = { ...answers.habits };
                if (outcome === value) delete habits[habit.id];
                else habits[habit.id] = value;
                set({ habits });
              };
              return (
                <View key={habit.id} className="gap-2">
                  <Text className="text-base text-fg">{habit.name}</Text>
                  <View className="flex-row gap-2">
                    <Choice
                      label={t.habits.done}
                      selected={outcome === "done"}
                      onPress={() => pick("done")}
                    />
                    <Choice
                      label={t.habits.notToday}
                      selected={outcome === "not_today"}
                      onPress={() => pick("not_today")}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </>
      );
    case "tasks":
      return (
        <>
          <Title title={t.checkin.tasks.title} hint={t.checkin.tasks.hint} />
          <View className="gap-4">
            {step.tasks.map((task) => {
              const outcome = answers.tasks[task.id];
              const pick = (value: TaskOutcome) => {
                const tasks = { ...answers.tasks };
                if (outcome === value) delete tasks[task.id];
                else tasks[task.id] = value;
                set({ tasks });
              };
              return (
                <View key={task.id} className="gap-2">
                  <Text className="text-base text-fg">{task.title}</Text>
                  <View className="flex-row flex-wrap gap-2">
                    {(["done", "postpone", "skip"] as const).map((value) => (
                      <Choice
                        key={value}
                        label={t.checkin.tasks[value]}
                        selected={outcome === value}
                        onPress={() => pick(value)}
                      />
                    ))}
                  </View>
                </View>
              );
            })}
          </View>
        </>
      );
    case "expenses":
      return (
        <>
          <Title title={t.expenses.title} hint={t.expenses.hint} />
          <BareInput
            accessibilityLabel={t.expenses.title}
            placeholder={t.expenses.placeholder}
            value={answers.expenses}
            onChangeText={(expenses) => set({ expenses })}
            maxLength={500}
            multiline
          />
        </>
      );
    case "more":
      return (
        <>
          <Title title={t.checkin.more.title} hint={t.checkin.more.hint} />
          <BareInput
            accessibilityLabel={t.checkin.more.title}
            placeholder={t.checkin.more.placeholder}
            value={answers.more}
            onChangeText={(more) => set({ more })}
            maxLength={1000}
            multiline
          />
        </>
      );
  }
}
