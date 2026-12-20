import { SheetScreen } from "@/ui/sheet-screen";
import { LoadError } from "@/ui/load-error";
import { LiquidButton } from "@/ui/liquid-button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated, { FadeIn, FadeInRight, ZoomIn } from "react-native-reanimated";

import { fmt, MOODS, useHome, useHomeT, type CheckinStep } from "@/home/model";
import { handOff } from "@/lib/handoff";
import { api } from "@/lib/api";
import { LiquidTube } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { BareInput, ChipGroup } from "@/ui/chips";
import { Entity } from "@/ui/entity";
import { ArrowLeftIcon, CheckIcon } from "@/ui/icons";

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

const CHECKIN_WRITES = [
  "home",
  "cards",
  "routines",
  "reading",
  "sport",
  "food",
];

/**
 * Check-in du soir : une question par écran, on avance tout seul après un choix simple.
 * Les dépenses et le texte libre partent ensuite dans le dump (on valide là-bas).
 */
export default function CheckinScreen() {
  const t = useHomeT();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const { data, isError, refetch } = useHome();
  // Les questions sont figées à l'ouverture : un rechargement ne les change pas en route.
  const [frozen, setFrozen] = useState<CheckinStep[] | null>(null);
  if (!frozen && data) setFrozen(data.checkin.steps);
  const steps = frozen ?? [];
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
      // Le check-in écrit aussi dans les modules.
      for (const key of CHECKIN_WRITES)
        void queryClient.invalidateQueries({ queryKey: [key] });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const text = [answers.expenses, answers.more]
        .map((s) => s.trim())
        .filter(Boolean)
        .join("\n");
      if (text) {
        router.replace({
          pathname: "/dump",
          params: { text: handOff(text), checkin: checkinId },
        });
        return;
      }
      setDone(true);
    },
  });

  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => router.back(), 1400);
    return () => clearTimeout(timer);
  }, [done]);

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
      <SheetScreen tall>
        <Animated.View
          entering={FadeIn}
          className="flex-1 items-center justify-center gap-6 px-8"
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
      </SheetScreen>
    );
  }

  if (!frozen && isError)
    return (
      <SheetScreen tall>
        <View className="flex-1 justify-center px-8">
          <LoadError onRetry={() => void refetch()} />
        </View>
      </SheetScreen>
    );

  // L'humeur est la seule réponse obligatoire.
  const canContinue = step?.kind !== "mood" || answers.mood.trim() !== "";
  const optional = step !== undefined && step.kind !== "mood";
  const answered = step ? stepAnswered(step, answers) : false;

  return (
    <SheetScreen
      tall
      footer={
        <View className="flex-row items-center gap-3">
          {index > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.checkin.back}
              hitSlop={6}
              disabled={save.isPending}
              onPress={back}
              className="size-11 items-center justify-center rounded-full active:bg-fg/6"
            >
              <ArrowLeftIcon size={20} color={colors.soft} />
            </Pressable>
          ) : null}
          <View className="flex-1">
            {last ? (
              <LiquidButton
                label={t.checkin.finish}
                disabled={!canContinue || !step}
                loading={save.isPending}
                onPress={next}
              />
            ) : (
              <LiquidButton
                label={answered || !optional ? t.checkin.next : t.checkin.skip}
                quiet={!answered}
                disabled={!canContinue || !step}
                onPress={next}
              />
            )}
          </View>
        </View>
      }
    >
      <View className="px-6 pt-8">
        <LiquidTube
          percent={((index + 1) / Math.max(steps.length, 1)) * 100}
          color={colors.accent}
          label={fmt(t.checkin.progress, {
            current: index + 1,
            total: steps.length,
          })}
        />
      </View>

      <ScrollView
        contentContainerClassName="gap-6 px-6 pb-6 pt-7"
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
    </SheetScreen>
  );
}

/** Une réponse est-elle donnée à cette étape ? (« Suivant » plutôt que « Passer ».) */
function stepAnswered(step: CheckinStep, a: Answers): boolean {
  switch (step.kind) {
    case "mood":
      return a.mood.trim() !== "";
    case "energy":
      return a.energy !== null;
    case "reading":
      return a.reading !== null;
    case "tasks":
      return Object.keys(a.tasks).length > 0;
    case "habits":
      return Object.keys(a.habits).length > 0;
    case "workout":
      return a.workout !== null;
    case "expenses":
      return a.expenses.trim() !== "";
    case "meal":
      return a.meal !== null;
    case "more":
      return a.more.trim() !== "";
  }
}

function Title({ title, hint }: { title: string; hint?: string }) {
  return (
    <View className="gap-1.5">
      <Text className="font-display text-2xl tracking-tight text-fg">
        {title}
      </Text>
      {hint ? <Text className="text-sm text-muted">{hint}</Text> : null}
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
            linked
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
          <View className="gap-5">
            <View className="flex-row items-end justify-between gap-2">
              {/* Bulles de plus en plus grandes : l'énergie qui monte. */}
              {[44, 48, 56, 60, 64].map((size, i) => {
                const value = i + 1;
                const selected = answers.energy === value;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={fmt(t.checkin.energy.value, { value })}
                    hitSlop={4}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      set({ energy: selected ? null : value });
                      if (!selected) onPicked();
                    }}
                    style={{
                      width: size,
                      height: size,
                      backgroundColor: selected
                        ? colors.accent
                        : colors.surface,
                      borderWidth: selected ? 0 : 1,
                      borderColor: `${colors.fg}0f`,
                      borderTopLeftRadius: size * 0.58,
                      borderTopRightRadius: size * 0.42,
                      borderBottomRightRadius: size * 0.55,
                      borderBottomLeftRadius: size * 0.45,
                    }}
                    className="items-center justify-center active:opacity-80"
                  >
                    <Text
                      className={`font-display text-lg ${selected ? "text-on-accent" : "text-soft"}`}
                    >
                      {value}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View className="flex-row justify-between">
              <Text className="text-xs text-muted">{t.checkin.energy.low}</Text>
              <Text className="text-xs text-muted">
                {t.checkin.energy.high}
              </Text>
            </View>
          </View>
        </>
      );
    case "reading":
      return (
        <>
          <Title
            title={t.checkin.reading.title}
            hint={`« ${step.book.title} »`}
          />
          <ChipGroup
            linked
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
            linked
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
            linked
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
          <View>
            {step.habits.map((habit, i) => {
              const outcome = answers.habits[habit.id];
              const pick = (value: HabitOutcome | undefined) => {
                const habits = { ...answers.habits };
                if (!value) delete habits[habit.id];
                else habits[habit.id] = value;
                set({ habits });
              };
              return (
                <View
                  key={habit.id}
                  className={`gap-2.5 py-3.5 ${i > 0 ? "border-t border-fg/6" : ""}`}
                >
                  <Text className="font-medium text-base text-fg">
                    {habit.name}
                  </Text>
                  <ChipGroup
                    linked
                    options={[
                      { value: "done", label: t.habits.done },
                      { value: "not_today", label: t.habits.notToday },
                    ]}
                    value={outcome ? [outcome] : []}
                    onChange={(v) => pick(v[0] as HabitOutcome | undefined)}
                  />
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
          <View>
            {step.tasks.map((task, i) => {
              const outcome = answers.tasks[task.id];
              const pick = (value: TaskOutcome | undefined) => {
                const tasks = { ...answers.tasks };
                if (!value) delete tasks[task.id];
                else tasks[task.id] = value;
                set({ tasks });
              };
              return (
                <View
                  key={task.id}
                  className={`gap-2.5 py-3.5 ${i > 0 ? "border-t border-fg/6" : ""}`}
                >
                  <View className="flex-row items-baseline gap-3">
                    {task.time ? (
                      <Text className="font-display text-sm text-muted">
                        {task.time}
                      </Text>
                    ) : null}
                    <Text className="flex-1 font-medium text-base text-fg">
                      {task.title}
                    </Text>
                  </View>
                  <ChipGroup
                    linked
                    options={(["done", "postpone", "skip"] as const).map(
                      (value) => ({ value, label: t.checkin.tasks[value] }),
                    )}
                    value={outcome ? [outcome] : []}
                    onChange={(v) => pick(v[0] as TaskOutcome | undefined)}
                  />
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
