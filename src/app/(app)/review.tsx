import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeInRight,
  LinearTransition,
  ZoomIn,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HOME_KEY } from "@/home/model";
import { useReviewT } from "@/i18n/review-messages";
import { rpc, rpcOk } from "@/lib/rpc";
import { money } from "@/modules/cards";
import {
  dayLabel,
  fmt,
  REVIEW_KEY,
  shiftDay,
  useReview,
  type Figure,
  type IntentionDraft,
  type ReviewView,
} from "@/review/model";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { Pill } from "@/ui/check-row";
import { Entity } from "@/ui/entity";
import { CheckIcon } from "@/ui/icons";

type Step =
  "brief" | "figures" | "progress" | "lingering" | "observations" | "next";
type TaskChoice = "keep" | "reschedule" | "drop";
type HabitChoice = "adjusted" | "kept";

/** Bilan de la semaine : une étape par écran, puis 1 ou 2 intentions pour la suivante. */
export default function ReviewScreen() {
  const t = useReviewT();
  const { data, isPending, isError, refetch } = useReview();
  const review = data?.available ? data.review : null;

  if (isPending)
    return (
      <Centered>
        <Entity size="lg" lively />
      </Centered>
    );
  if (isError)
    return (
      <Centered>
        <Text className="text-center text-base text-soft">
          {t.review.error}
        </Text>
        <Button
          label={t.review.next}
          variant="secondary"
          onPress={() => void refetch()}
        />
      </Centered>
    );
  if (!review || review.status !== "PENDING")
    return (
      <Centered>
        <Entity size="md" />
        <Text className="text-center text-base text-soft">
          {t.review.notAvailable}
        </Text>
        <Button
          label={t.review.back}
          variant="secondary"
          onPress={() => router.back()}
        />
      </Centered>
    );
  return <Flow review={review} />;
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <Animated.View
      entering={FadeIn}
      className="flex-1 items-center justify-center gap-6 bg-bg px-8"
    >
      {children}
    </Animated.View>
  );
}

function Flow({ review }: { review: ReviewView }) {
  const t = useReviewT();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const client = useQueryClient();
  const { facts } = review;
  const [index, setIndex] = useState(0);
  const [tasks, setTasks] = useState<Record<string, TaskChoice>>({});
  const [habits, setHabits] = useState<Record<string, HabitChoice>>({});
  const [intentions, setIntentions] = useState<IntentionDraft[]>([]);
  const [done, setDone] = useState<number | null>(null);

  const steps: Step[] = [
    "brief",
    "figures",
    ...(facts.progress ? (["progress"] as const) : []),
    ...(facts.lingering.tasks.length + facts.lingering.habits.length > 0
      ? (["lingering"] as const)
      : []),
    ...(facts.observations.length > 0 ? (["observations"] as const) : []),
    "next",
  ];
  const step = steps[index];
  const last = index === steps.length - 1;

  const refresh = () => {
    void client.invalidateQueries({ queryKey: HOME_KEY });
    void client.invalidateQueries({ queryKey: ["cards"] });
  };
  // Le bilan n'est rechargé qu'en sortant : sinon l'écran de fin disparaît (statut DONE).
  const leave = () => {
    void client.invalidateQueries({ queryKey: REVIEW_KEY });
    router.back();
  };
  const finish = useMutation({
    mutationFn: () =>
      rpcOk("review", "completeReviewAction", {
        weekStart: review.weekStart,
        tasks,
        habits,
        intentions: intentions.map((i) => ({ ...i, origin: "AI" })),
      }),
    onSuccess: () => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      refresh();
      setDone(intentions.length);
    },
  });
  const skip = useMutation({
    mutationFn: () => rpcOk("review", "skipReviewAction", review.weekStart),
    onSuccess: () => {
      refresh();
      leave();
    },
  });

  if (done !== null)
    return (
      <Centered>
        <Animated.View entering={ZoomIn.springify().damping(12)}>
          <Entity size="lg" lively>
            <CheckIcon
              size={44}
              color="rgba(255,255,255,0.92)"
              strokeWidth={2.4}
            />
          </Entity>
        </Animated.View>
        <View className="items-center gap-2">
          <Text className="font-display text-2xl text-fg">
            {t.review.end.title}
          </Text>
          <Text className="text-center text-base text-soft">
            {t.review.end.body}
          </Text>
          {done > 0 ? (
            <Text className="text-base" style={{ color: colors.accent }}>
              {fmt(t.review.end.intentions, { count: done })}
            </Text>
          ) : null}
        </View>
        <Button label={t.review.end.home} onPress={leave} />
      </Centered>
    );

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <View className="gap-3 px-6 pt-4">
        <View className="h-1.5 overflow-hidden rounded-full bg-fg/8">
          <Animated.View
            layout={LinearTransition.duration(300)}
            className="h-full rounded-full"
            style={{
              width: `${((index + 1) / steps.length) * 100}%`,
              backgroundColor: colors.accent,
            }}
          />
        </View>
        <Text className="text-sm text-muted">
          {fmt(t.review.weekRange, {
            from: dayLabel(facts.weekStart, false),
            to: dayLabel(facts.weekEnd, false),
          })}
        </Text>
      </View>

      <ScrollView contentContainerClassName="gap-5 px-6 pb-6 pt-6">
        <Animated.View
          key={step}
          entering={FadeInRight.duration(260)}
          className="gap-5"
        >
          <Text className="font-display text-3xl tracking-tight text-fg">
            {t.review.steps[step]}
          </Text>
          {step === "brief" ? <Brief review={review} /> : null}
          {step === "figures" ? (
            <Figures figures={facts.figures} currency={facts.currency} />
          ) : null}
          {step === "progress" ? <Progress review={review} /> : null}
          {step === "lingering" ? (
            <Lingering
              review={review}
              tasks={tasks}
              setTask={(id, choice) =>
                setTasks((c) => ({ ...c, [id]: choice }))
              }
              habits={habits}
              setHabit={(id, choice) =>
                setHabits((c) => ({ ...c, [id]: choice }))
              }
            />
          ) : null}
          {step === "observations" ? <Observations review={review} /> : null}
          {step === "next" ? (
            <Intentions
              proposals={review.proposals}
              chosen={intentions}
              setChosen={setIntentions}
            />
          ) : null}
        </Animated.View>
        {finish.isError || skip.isError ? (
          <Text className="text-sm text-danger">{t.review.error}</Text>
        ) : null}
      </ScrollView>

      <View
        className="flex-row items-center gap-2 px-6 pt-3"
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
      >
        {index > 0 ? (
          <Button
            label={t.review.back}
            variant="ghost"
            onPress={() => setIndex((i) => i - 1)}
          />
        ) : (
          <Button
            label={t.review.skip}
            variant="ghost"
            loading={skip.isPending}
            onPress={() => skip.mutate()}
          />
        )}
        <View className="flex-1" />
        <Button
          label={last ? t.review.finish : t.review.next}
          loading={finish.isPending}
          onPress={() => (last ? finish.mutate() : setIndex((i) => i + 1))}
        />
      </View>
    </View>
  );
}

function Highlight({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <View className="flex-row items-center gap-3 rounded-3xl border border-fg/12 bg-surface px-4 py-3">
      <View
        style={{
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: colors.accent,
        }}
      />
      <Text className="flex-1 text-base text-fg">{children}</Text>
    </View>
  );
}

function Brief({ review }: { review: ReviewView }) {
  const t = useReviewT();
  const { facts } = review;
  const quiet = facts.figures.every((f) => f.current === 0);
  const { bestHabit, topCategory, booksFinished } = facts.highlights;
  return (
    <>
      <Text className="text-lg leading-7 text-soft">
        {review.summary ||
          (quiet ? t.review.brief.quiet : t.review.brief.fallback)}
      </Text>
      {bestHabit ? (
        <Highlight>
          {fmt(t.review.figures.bestHabit, {
            name: bestHabit.name,
            count: bestHabit.checks,
          })}
        </Highlight>
      ) : null}
      {topCategory ? (
        <Highlight>
          {fmt(t.review.figures.topCategory, {
            category:
              (t.categories as Record<string, string>)[topCategory.category] ??
              topCategory.category,
            amount: money(topCategory.amount, facts.currency),
          })}
        </Highlight>
      ) : null}
      {booksFinished.map((title) => (
        <Highlight key={title}>
          {fmt(t.review.figures.bookFinished, { title })}
        </Highlight>
      ))}
    </>
  );
}

function Figures({
  figures,
  currency,
}: {
  figures: Figure[];
  currency: string;
}) {
  const t = useReviewT();
  const value = (figure: Figure, n: number) =>
    figure.unit === "money"
      ? money(n, currency)
      : figure.unit === "minutes"
        ? fmt(t.review.figures.minutes, { count: n })
        : figure.unit === "percent"
          ? fmt(t.review.figures.percent, { count: n })
          : String(n);
  return (
    <View className="flex-row flex-wrap gap-2">
      {figures.map((figure) => (
        <View
          key={figure.key}
          className="w-[48%] grow gap-1 rounded-3xl border border-fg/12 bg-surface px-4 py-4"
        >
          <Text className="font-display text-2xl text-fg">
            {value(figure, figure.current)}
          </Text>
          <Text className="text-sm text-soft">
            {t.review.figures[figure.key]}
          </Text>
          <Text className="text-xs text-muted">
            {fmt(t.review.figures.previous, {
              value: value(figure, figure.previous),
            })}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Progress({ review }: { review: ReviewView }) {
  const t = useReviewT();
  const { colors } = useTheme();
  const p = review.facts.progress!;
  return (
    <>
      <View className="gap-1">
        <Text
          className="font-display text-3xl"
          style={{ color: colors.accent }}
        >
          {fmt(t.review.progress.xpWeek, { xp: p.xpWeek })}
        </Text>
        <Text className="text-base text-soft">
          {fmt(t.review.progress.level, { level: p.level })} ·{" "}
          {fmt(t.review.progress.streak, { count: p.streakDays })}
        </Text>
      </View>
      {p.questsDone.length + p.questsFailed.length === 0 ? (
        <Text className="text-base text-muted">
          {t.review.progress.noQuests}
        </Text>
      ) : (
        <View className="gap-2">
          {p.questsDone.map((q) => (
            <View key={q.title} className="flex-row items-center gap-3">
              <CheckIcon size={18} color={colors.accent} />
              <Text className="flex-1 text-base text-fg">{q.title}</Text>
              <Pill label={`+${q.xp} XP`} />
            </View>
          ))}
          {p.questsFailed.map((q) => (
            <Text key={q.title} className="text-base text-muted">
              {q.title}
            </Text>
          ))}
        </View>
      )}
    </>
  );
}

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

function Lingering({
  review,
  tasks,
  setTask,
  habits,
  setHabit,
}: {
  review: ReviewView;
  tasks: Record<string, TaskChoice>;
  setTask: (id: string, choice: TaskChoice) => void;
  habits: Record<string, HabitChoice>;
  setHabit: (id: string, choice: HabitChoice) => void;
}) {
  const t = useReviewT();
  const l = t.review.lingering;
  const [picking, setPicking] = useState<string | null>(null);
  // Les choix s'appliquent tout de suite (comme sur le web) ; le bilan les garde en mémoire.
  const act = useMutation({
    mutationFn: (run: () => Promise<unknown>) => run(),
  });
  // Replanifier : un des 7 prochains jours (à partir de demain).
  const start = shiftDay(review.facts.weekEnd, 1);
  const days = Array.from({ length: 7 }, (_, i) => shiftDay(start, i));

  return (
    <>
      <Text className="text-base text-soft">{l.intro}</Text>
      {review.facts.lingering.tasks.length > 0 ? (
        <View className="gap-4">
          <Text className="text-sm font-semibold text-muted">{l.tasks}</Text>
          {review.facts.lingering.tasks.map((task) => {
            const choice = tasks[task.id];
            return (
              <View key={task.id} className="gap-2">
                <View className="gap-0.5">
                  <Text className="text-base text-fg">{task.title}</Text>
                  <Text className="text-xs text-muted">
                    {task.postponed >= 2
                      ? fmt(l.postponed, { count: task.postponed })
                      : fmt(l.overdue, { days: task.overdueDays })}
                  </Text>
                </View>
                <View className="flex-row flex-wrap gap-2">
                  <Choice
                    label={l.keep}
                    selected={choice === "keep"}
                    onPress={() => setTask(task.id, "keep")}
                  />
                  <Choice
                    label={l.reschedule}
                    selected={choice === "reschedule" || picking === task.id}
                    onPress={() =>
                      setPicking(picking === task.id ? null : task.id)
                    }
                  />
                  <Choice
                    label={l.drop}
                    selected={choice === "drop"}
                    onPress={() =>
                      act.mutate(
                        () =>
                          rpcOk("tasks", "setTaskStatus", {
                            id: task.id,
                            status: "SKIPPED",
                          }),
                        { onSuccess: () => setTask(task.id, "drop") },
                      )
                    }
                  />
                </View>
                {picking === task.id ? (
                  <Animated.View
                    entering={FadeIn}
                    className="flex-row flex-wrap gap-2"
                  >
                    {days.map((day) => (
                      <Choice
                        key={day}
                        label={dayLabel(day)}
                        selected={false}
                        onPress={() =>
                          act.mutate(
                            () =>
                              rpcOk("review", "rescheduleTaskAction", {
                                id: task.id,
                                day,
                              }),
                            {
                              onSuccess: () => {
                                setTask(task.id, "reschedule");
                                setPicking(null);
                              },
                            },
                          )
                        }
                      />
                    ))}
                  </Animated.View>
                ) : null}
              </View>
            );
          })}
        </View>
      ) : null}
      {review.facts.lingering.habits.length > 0 ? (
        <View className="gap-4">
          <Text className="text-sm font-semibold text-muted">{l.habits}</Text>
          {review.facts.lingering.habits.map((habit) => {
            const choice = habits[habit.id];
            const a = habit.adjustment;
            const proposal =
              a.kind === "frequency"
                ? fmt(l.adjust.frequency, { count: a.timesPerWeek })
                : a.kind === "duration"
                  ? fmt(l.adjust.duration, { minutes: a.minutes })
                  : l.adjust.pause;
            return (
              <View key={habit.id} className="gap-2">
                <View className="gap-0.5">
                  <Text className="text-base text-fg">{habit.name}</Text>
                  <Text className="text-xs text-muted">
                    {fmt(l.regularity, { percent: habit.regularityPercent })}
                  </Text>
                </View>
                <View className="flex-row flex-wrap gap-2">
                  <Choice
                    label={`${l.apply} · ${proposal}`}
                    selected={choice === "adjusted"}
                    onPress={() =>
                      act.mutate(
                        () => rpcOk("routines", "applyAdjustment", habit.id),
                        {
                          onSuccess: () => setHabit(habit.id, "adjusted"),
                        },
                      )
                    }
                  />
                  <Choice
                    label={l.keepHabit}
                    selected={choice === "kept"}
                    onPress={() =>
                      act.mutate(
                        () => rpc("routines", "dismissAdjustment", habit.id),
                        {
                          onSuccess: () => setHabit(habit.id, "kept"),
                        },
                      )
                    }
                  />
                </View>
              </View>
            );
          })}
        </View>
      ) : null}
    </>
  );
}

function Observations({ review }: { review: ReviewView }) {
  const t = useReviewT();
  const o = t.review.observations;
  return (
    <>
      <Text className="text-base text-muted">{o.intro}</Text>
      {review.facts.observations.map((obs) => (
        <Highlight key={obs.kind}>
          {obs.kind === "readingMoment"
            ? fmt(o.readingMoment, {
                moment: o.moments[obs.moment],
                percent: obs.percent,
              })
            : obs.kind === "energyWorkout"
              ? fmt(o.energyWorkout, {
                  with: obs.withWorkout,
                  without: obs.withoutWorkout,
                })
              : fmt(o.weekendSpending, { percent: obs.percent })}
        </Highlight>
      ))}
      <Text className="text-xs text-muted">{o.caution}</Text>
    </>
  );
}

const MAX_INTENTIONS = 2;

function Intentions({
  proposals,
  chosen,
  setChosen,
}: {
  proposals: IntentionDraft[];
  chosen: IntentionDraft[];
  setChosen: (update: (list: IntentionDraft[]) => IntentionDraft[]) => void;
}) {
  const t = useReviewT();
  const { colors } = useTheme();
  const i = t.review.intentions;
  const full = chosen.length >= MAX_INTENTIONS;
  return (
    <>
      <Text className="text-base text-soft">{i.hint}</Text>
      {proposals.length === 0 ? (
        <Text className="text-base text-muted">{i.none}</Text>
      ) : null}
      {proposals.map((draft) => {
        const isChosen = chosen.some((c) => c.metric === draft.metric);
        return (
          <Pressable
            key={draft.metric}
            accessibilityRole="checkbox"
            accessibilityLabel={draft.title}
            accessibilityState={{
              checked: isChosen,
              disabled: !isChosen && full,
            }}
            disabled={!isChosen && full}
            onPress={() => {
              void Haptics.selectionAsync();
              setChosen((list) =>
                isChosen
                  ? list.filter((c) => c.metric !== draft.metric)
                  : [...list, draft],
              );
            }}
            className={`flex-row items-center gap-3 rounded-3xl border p-4 ${
              isChosen
                ? "border-accent/40 bg-accent/12"
                : "border-fg/12 bg-surface"
            } ${!isChosen && full ? "opacity-40" : ""}`}
          >
            <View
              className="size-7 items-center justify-center rounded-full border-2 border-fg/15"
              style={
                isChosen
                  ? {
                      backgroundColor: colors.accent,
                      borderColor: colors.accent,
                    }
                  : undefined
              }
            >
              {isChosen ? (
                <CheckIcon size={15} color={colors.onAccent} strokeWidth={3} />
              ) : null}
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="text-base font-semibold text-fg">
                {draft.title}
              </Text>
              <Text className="text-sm text-muted">
                {fmt(t.metric[draft.metric], { target: draft.target })}
              </Text>
            </View>
          </Pressable>
        );
      })}
      <Text className="text-xs text-muted">
        {fmt(i.count, { count: chosen.length })}
      </Text>
    </>
  );
}
