import { LiquidButton } from "@/ui/liquid-button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated, { FadeIn, FadeInRight, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HOME_KEY } from "@/home/model";
import { deviceLocale } from "@/i18n";
import { useProgressT } from "@/i18n/progress-messages";
import { useReviewT } from "@/i18n/review-messages";
import { rpc, rpcOk } from "@/lib/rpc";
import { money } from "@/modules/cards";
import { Drop } from "@/modules/routines/liquid-parts";
import { LiquidBar } from "@/progress/liquid";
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
import type { ModuleTone } from "@/theme/palette";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { Entity } from "@/ui/entity";
import { Backdrop } from "@/ui/backdrop";
import { ChipGroup } from "@/ui/chips";
import { ArrowLeftIcon, CheckIcon } from "@/ui/icons";
import { bottomSpace } from "@/ui/bottom-space";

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
  const [confirmSkip, setConfirmSkip] = useState(false);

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
          <Text className="text-center text-sm text-soft">
            {t.review.end.body}
          </Text>
          {done > 0 ? (
            <Text className="text-center text-sm text-accent">
              {fmt(t.review.end.intentions, { count: done })}
            </Text>
          ) : null}
        </View>
        <View className="w-full items-center gap-2">
          <View className="w-full">
            <LiquidButton label={t.review.end.home} onPress={leave} />
          </View>
          <Button
            label={t.review.end.quests}
            variant="secondary"
            onPress={() => {
              void client.invalidateQueries({ queryKey: REVIEW_KEY });
              router.replace("/progress");
            }}
          />
        </View>
      </Centered>
    );

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <Backdrop />
      <ScrollView contentContainerClassName="gap-6 px-5 pb-6 pt-4">
        {/* Comme le web : goutte de retour, titre, puis la semaine en petit. */}
        <View className="gap-3">
          <View className="flex-row items-center gap-3">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.review.back}
              hitSlop={8}
              onPress={leave}
              className="active:opacity-80"
            >
              <Entity
                size={44}
                fixed
                gradient={[colors.accent, colors.accent, colors.accent]}
              >
                <ArrowLeftIcon
                  size={20}
                  color={colors.onAccent}
                  strokeWidth={2.2}
                />
              </Entity>
            </Pressable>
            <Text
              accessibilityRole="header"
              numberOfLines={1}
              className="flex-1 font-display text-xl tracking-tight text-fg"
            >
              {t.review.title}
            </Text>
          </View>
          <Text className="text-sm text-muted">
            {fmt(t.review.weekRange, {
              from: dayLabel(facts.weekStart, false),
              to: dayLabel(facts.weekEnd, false),
            })}
          </Text>
        </View>
        {/* Avancée : l'étape en cours et une jauge liquide ; « passer » discret en face. */}
        <View className="gap-2">
          <View className="flex-row items-baseline justify-between gap-3">
            <Text className="text-xs text-muted">
              {fmt(t.review.stepOf, {
                current: index + 1,
                total: steps.length,
              })}
            </Text>
            {confirmSkip ? null : (
              <Pressable hitSlop={8} onPress={() => setConfirmSkip(true)}>
                <Text className="text-xs text-muted">{t.review.skip}</Text>
              </Pressable>
            )}
          </View>
          <LiquidBar ratio={(index + 1) / steps.length} size="sm" />
        </View>

        {confirmSkip ? (
          <Animated.View entering={FadeIn} className={`${CARD} gap-3 py-4`}>
            <Text className="text-sm text-fg">{t.review.skipConfirm}</Text>
            <View className="flex-row flex-wrap gap-2">
              <SmallButton
                label={t.review.skipYes}
                variant="secondary"
                onPress={() => skip.mutate()}
              />
              <SmallButton
                label={t.review.cancel}
                variant="ghost"
                onPress={() => setConfirmSkip(false)}
              />
            </View>
          </Animated.View>
        ) : null}

        <Animated.View
          key={step}
          entering={FadeInRight.duration(260)}
          className="gap-5"
        >
          <Text className="font-display text-2xl tracking-tight text-fg">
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
        className="flex-row items-center justify-between gap-3 px-5 pt-3"
        style={{ paddingBottom: bottomSpace(insets.bottom) }}
      >
        {index > 0 ? (
          <Button
            label={t.review.back}
            variant="ghost"
            onPress={() => setIndex((i) => i - 1)}
          />
        ) : null}
        <View className="flex-1">
          <LiquidButton
            label={last ? t.review.finish : t.review.next}
            loading={finish.isPending}
            onPress={() => (last ? finish.mutate() : setIndex((i) => i + 1))}
          />
        </View>
      </View>
    </View>
  );
}

/** Carte de la revue (comme le web) : surface douce, pas de bordure. */
const CARD = "rounded-4xl bg-surface/70 p-6";
const EYEBROW = "font-semibold text-xs uppercase tracking-[2.4px]";

/** Petit bouton (choix d'une ligne) : plein, secondaire ou discret. */
function SmallButton({
  label,
  variant,
  onPress,
  disabled,
}: {
  label: string;
  variant: "primary" | "secondary" | "ghost";
  onPress: () => void;
  disabled?: boolean;
}) {
  const box =
    variant === "primary"
      ? "bg-accent"
      : variant === "secondary"
        ? "border border-fg/8 bg-surface"
        : "";
  const text =
    variant === "primary"
      ? "text-on-accent"
      : variant === "secondary"
        ? "text-fg"
        : "text-soft";
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      className={`h-9 justify-center self-start rounded-full px-4 active:opacity-70 ${box} ${disabled ? "opacity-50" : ""}`}
    >
      <Text className={`font-semibold text-sm ${text}`}>{label}</Text>
    </Pressable>
  );
}

/** Puce : une petite goutte d'accent. */
function Highlight({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <View className="flex-row gap-2.5">
      <View style={{ paddingTop: 7 }}>
        <Drop color={colors.accent} size={6} />
      </View>
      <Text className="flex-1 text-sm text-soft">{children}</Text>
    </View>
  );
}

/** Choix fait : la réponse en vert, cochée. */
function Chosen({ label }: { label: string }) {
  const { colors } = useTheme();
  return (
    <View className="flex-row items-center gap-2">
      <CheckIcon size={16} color={colors.accent} />
      <Text className="text-sm text-accent">{label}</Text>
    </View>
  );
}

function Brief({ review }: { review: ReviewView }) {
  const t = useReviewT();
  const { facts } = review;
  const quiet = facts.figures.every((f) => f.current === 0);
  const { bestHabit, topCategory, booksFinished } = facts.highlights;
  const any = bestHabit || topCategory || booksFinished.length > 0;
  return (
    <View className={`${CARD} gap-5`}>
      <View className="flex-row items-start gap-4">
        <Entity size={48} />
        <Text className="flex-1 pt-1 font-display text-lg leading-7 text-fg">
          {review.summary ||
            (quiet ? t.review.brief.quiet : t.review.brief.fallback)}
        </Text>
      </View>
      {any ? (
        <View className="gap-2">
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
                  (t.categories as Record<string, string>)[
                    topCategory.category
                  ] ?? topCategory.category,
                amount: money(topCategory.amount, facts.currency),
              })}
            </Highlight>
          ) : null}
          {booksFinished.map((title) => (
            <Highlight key={title}>
              {fmt(t.review.figures.bookFinished, { title })}
            </Highlight>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** Couleur de chaque chiffre : celle de son module. */
const FIGURE_TONE: Record<Figure["key"], ModuleTone | "accent"> = {
  spent: "budget",
  workouts: "sport",
  workoutMinutes: "sport",
  readingDays: "read",
  pages: "read",
  habitRate: "routine",
  mealsCooked: "food",
  tasksDone: "accent",
  checkins: "accent",
};

function Figures({
  figures,
  currency,
}: {
  figures: Figure[];
  currency: string;
}) {
  const t = useReviewT();
  const { colors } = useTheme();
  const value = (figure: Figure, n: number) =>
    figure.unit === "money"
      ? money(n, currency)
      : figure.unit === "minutes"
        ? fmt(t.review.figures.minutes, { count: n })
        : figure.unit === "percent"
          ? fmt(t.review.figures.percent, { count: n })
          : String(n);
  return (
    <View className="gap-3">
      {figures.map((figure) => {
        const max = Math.max(figure.current, figure.previous, 1);
        const tone = FIGURE_TONE[figure.key];
        const color = tone === "accent" ? colors.accent : colors[tone];
        const trend =
          figure.current === figure.previous
            ? "same"
            : figure.current > figure.previous
              ? "up"
              : "down";
        return (
          <View key={figure.key} className={`${CARD} gap-3 p-5`}>
            <View className="flex-row items-baseline justify-between gap-3">
              <Text className="flex-1 font-medium text-sm text-soft">
                {t.review.figures[figure.key]}
              </Text>
              <Text className="font-display text-2xl text-fg">
                {value(figure, figure.current)}
              </Text>
            </View>
            <LiquidBar ratio={figure.current / max} size="sm" color={color} />
            {/* La semaine d'avant : une barre plus discrète, à la même échelle. */}
            <View className="h-1.5 w-full overflow-hidden rounded-full bg-fg/6">
              <View
                className="h-full rounded-full"
                style={{
                  width: `${Math.round((figure.previous / max) * 100)}%`,
                  backgroundColor: `${color}4d`,
                }}
              />
            </View>
            <View className="flex-row justify-between gap-3">
              <Text className="text-xs text-muted">
                {fmt(t.review.figures.previous, {
                  value: value(figure, figure.previous),
                })}
              </Text>
              <Text className="text-xs text-muted">
                {t.review.figures[trend]}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function Progress({ review }: { review: ReviewView }) {
  const t = useReviewT();
  const tp = useProgressT();
  const { colors } = useTheme();
  const p = review.facts.progress!;
  const questLabel = (title: string) =>
    (tp.quests.defaultTitle as Record<string, string>)[title] ?? title;
  const badges = p.badges.flatMap((key) => {
    const item = (tp.badges.items as Record<string, { name: string }>)[key];
    return item ? [item.name] : [];
  });
  return (
    <View className={`${CARD} gap-5`}>
      <View className="flex-row flex-wrap items-baseline gap-x-4 gap-y-1">
        <Text className="font-display text-3xl text-accent">
          {fmt(t.review.progress.xpWeek, { xp: p.xpWeek })}
        </Text>
        <Text className="text-sm text-soft">
          {fmt(t.review.progress.level, { level: p.level })} ·{" "}
          {fmt(t.review.progress.streak, { count: p.streakDays })}
        </Text>
      </View>
      {p.questsDone.length + p.questsFailed.length === 0 ? (
        <Text className="text-sm text-muted">{t.review.progress.noQuests}</Text>
      ) : (
        <View className="gap-4">
          {p.questsDone.length > 0 ? (
            <View className="gap-2">
              <Text className={`${EYEBROW} text-accent`}>
                {t.review.progress.questsDone}
              </Text>
              {p.questsDone.map((q, i) => (
                <View key={i} className="flex-row items-center gap-2">
                  <CheckIcon size={16} color={colors.accent} />
                  <Text className="flex-1 text-sm text-fg">
                    {questLabel(q.title)}
                  </Text>
                  <Text className="text-xs text-accent">+{q.xp} XP</Text>
                </View>
              ))}
            </View>
          ) : null}
          {p.questsFailed.length > 0 ? (
            <View className="gap-2">
              <Text className={`${EYEBROW} text-muted`}>
                {t.review.progress.questsFailed}
              </Text>
              {p.questsFailed.map((q, i) => (
                <Text key={i} className="text-sm text-soft">
                  {questLabel(q.title)}
                </Text>
              ))}
            </View>
          ) : null}
        </View>
      )}
      {badges.length > 0 ? (
        <View className="gap-2">
          <Text className={`${EYEBROW} text-accent`}>
            {t.review.progress.badges}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {badges.map((name) => (
              <View
                key={name}
                className="rounded-full border border-accent/25 bg-accent/10 px-3 py-1.5"
              >
                <Text className="font-medium text-xs text-fg">{name}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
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
  const [rescheduled, setRescheduled] = useState<Record<string, string>>({});
  // Les choix s'appliquent tout de suite (comme sur le web) ; le bilan les garde en mémoire.
  const act = useMutation({
    mutationFn: (run: () => Promise<unknown>) => run(),
  });
  // Replanifier : un des 7 prochains jours (à partir de demain).
  const start = shiftDay(review.facts.weekEnd, 1);
  const days = Array.from({ length: 7 }, (_, i) => shiftDay(start, i));

  return (
    <>
      <Text className="text-sm text-soft">{l.intro}</Text>
      {review.facts.lingering.tasks.length > 0 ? (
        <View className="gap-3">
          <Text className={`${EYEBROW} text-accent`}>{l.tasks}</Text>
          {review.facts.lingering.tasks.map((task) => {
            const choice = tasks[task.id];
            return (
              <View key={task.id} className={`${CARD} gap-3 p-5`}>
                <View className="gap-1">
                  <Text className="font-medium text-base text-fg">
                    {task.title}
                  </Text>
                  <Text className="text-xs text-muted">
                    {task.postponed >= 2
                      ? fmt(l.postponed, { count: task.postponed })
                      : fmt(l.overdue, { days: task.overdueDays })}
                  </Text>
                </View>
                {choice ? (
                  <Chosen
                    label={
                      choice === "keep"
                        ? l.kept
                        : choice === "reschedule"
                          ? `${l.rescheduled} · ${dayLabel(rescheduled[task.id] ?? start)}`
                          : l.dropped
                    }
                  />
                ) : picking === task.id ? (
                  <Animated.View entering={FadeIn} className="gap-2">
                    <ChipGroup
                      linked
                      options={days.map((day) => ({
                        value: day,
                        label: dayLabel(day),
                      }))}
                      value={[]}
                      onChange={([day]) => {
                        if (!day || act.isPending) return;
                        act.mutate(
                          () =>
                            rpcOk("review", "rescheduleTaskAction", {
                              id: task.id,
                              day,
                            }),
                          {
                            onSuccess: () => {
                              setRescheduled((r) => ({ ...r, [task.id]: day }));
                              setTask(task.id, "reschedule");
                              setPicking(null);
                            },
                          },
                        );
                      }}
                    />
                    <SmallButton
                      label={t.review.cancel}
                      variant="ghost"
                      onPress={() => setPicking(null)}
                    />
                  </Animated.View>
                ) : (
                  <View className="flex-row flex-wrap gap-2">
                    <SmallButton
                      label={l.keep}
                      variant="secondary"
                      onPress={() => setTask(task.id, "keep")}
                    />
                    <SmallButton
                      label={l.reschedule}
                      variant="secondary"
                      onPress={() => setPicking(task.id)}
                    />
                    <SmallButton
                      label={l.drop}
                      variant="ghost"
                      disabled={act.isPending}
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
                )}
              </View>
            );
          })}
        </View>
      ) : null}
      {review.facts.lingering.habits.length > 0 ? (
        <View className="gap-3">
          <Text className={`${EYEBROW} text-accent`}>{l.habits}</Text>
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
              <View key={habit.id} className={`${CARD} gap-3 p-5`}>
                <View className="gap-1">
                  <Text className="font-medium text-base text-fg">
                    {habit.name}
                  </Text>
                  <Text className="text-xs text-muted">
                    {fmt(l.regularity, { percent: habit.regularityPercent })}
                  </Text>
                </View>
                {choice ? (
                  <Chosen
                    label={
                      choice === "adjusted"
                        ? `${l.applied} · ${proposal}`
                        : l.habitKept
                    }
                  />
                ) : (
                  <View className="flex-row flex-wrap gap-2">
                    <SmallButton
                      label={`${l.apply} · ${proposal}`}
                      variant="primary"
                      disabled={act.isPending}
                      onPress={() =>
                        act.mutate(
                          () => rpcOk("routines", "applyAdjustment", habit.id),
                          { onSuccess: () => setHabit(habit.id, "adjusted") },
                        )
                      }
                    />
                    <SmallButton
                      label={l.keepHabit}
                      variant="ghost"
                      disabled={act.isPending}
                      onPress={() =>
                        act.mutate(
                          () => rpc("routines", "dismissAdjustment", habit.id),
                          { onSuccess: () => setHabit(habit.id, "kept") },
                        )
                      }
                    />
                  </View>
                )}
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
  const one = (n: number) =>
    new Intl.NumberFormat(deviceLocale, { maximumFractionDigits: 1 }).format(n);
  return (
    <View className={`${CARD} gap-4`}>
      <Text className="text-sm text-muted">{o.intro}</Text>
      <View className="gap-3">
        {review.facts.observations.map((obs) => (
          <Highlight key={obs.kind}>
            {obs.kind === "readingMoment"
              ? fmt(o.readingMoment, {
                  moment: o.moments[obs.moment],
                  percent: obs.percent,
                })
              : obs.kind === "energyWorkout"
                ? fmt(o.energyWorkout, {
                    with: one(obs.withWorkout),
                    without: one(obs.withoutWorkout),
                  })
                : fmt(o.weekendSpending, { percent: obs.percent })}
          </Highlight>
        ))}
      </View>
      <Text className="text-xs text-muted">{o.caution}</Text>
    </View>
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
    <View className="gap-3">
      <View className="flex-row items-baseline justify-between gap-3">
        <Text className="font-display text-lg tracking-tight text-fg">
          {i.title}
        </Text>
        <Text className="text-xs text-muted">
          {fmt(i.count, { count: chosen.length })}
        </Text>
      </View>
      <Text className="text-sm text-soft">{i.hint}</Text>
      {proposals.length === 0 ? (
        <Text className="text-sm text-muted">{i.none}</Text>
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
            className={`flex-row items-center gap-3 rounded-4xl border p-4 active:opacity-80 ${
              isChosen
                ? "border-accent/40 bg-accent/12"
                : "border-fg/10 bg-surface/70"
            } ${!isChosen && full ? "opacity-40" : ""}`}
          >
            <View
              className="size-6 items-center justify-center rounded-full border"
              style={{
                backgroundColor: isChosen ? colors.accent : undefined,
                borderColor: isChosen ? colors.accent : `${colors.fg}33`,
              }}
            >
              {isChosen ? (
                <CheckIcon
                  size={14}
                  color={colors.onAccent}
                  strokeWidth={2.5}
                />
              ) : null}
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="font-medium text-sm text-fg">{draft.title}</Text>
              <Text className="text-xs text-muted">
                {fmt(t.metric[draft.metric], { target: draft.target })}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
