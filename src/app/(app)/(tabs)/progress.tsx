import { HeartIcon } from "@/onboarding/choice-icons";
import { BubbleIcon } from "@/ui/bubble-icon";
import { WeekThread } from "@/ui/week-thread";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  FadeInDown,
  LinearTransition,
} from "react-native-reanimated";

import { BlobCheck, HomeBlock, LinkedBlocks } from "@/home/blob";
import { deviceLocale, useT } from "@/i18n";
import { useProgressT } from "@/i18n/progress-messages";
import { HistoryIcon, SparkIcon, StarIcon } from "@/progress/icons";
import { BadgeDrop, LiquidBar } from "@/progress/liquid";
import {
  fmt,
  PROGRESS_KEY,
  questGoal,
  questTitle,
  useProgress,
  useQuestDetail,
  type BadgeView,
  type QuestView,
} from "@/progress/model";
import { useTheme } from "@/theme/theme";
import { Entity } from "@/ui/entity";
import { GlassSheet } from "@/ui/glass-sheet";
import { BoltIcon, ListIcon } from "@/ui/icons";
import { Screen } from "@/ui/screen";
import { Skeleton } from "@/ui/skeleton";

type Data = NonNullable<ReturnType<typeof useProgress>["data"]>;

/** Progression (comme le web) : niveau et titre, puis quêtes, série, badges, XP des 7 jours reliés. */
export default function ProgressTab() {
  const tabs = useT();
  const client = useQueryClient();
  const { data, isPending, isError, isRefetching } = useProgress();
  const [quest, setQuest] = useState<QuestView | null>(null);
  const [badge, setBadge] = useState<BadgeView | null>(null);

  return (
    <Screen
      title={tabs.tabs.progress}
      refreshing={isRefetching}
      onRefresh={() =>
        void client.invalidateQueries({ queryKey: PROGRESS_KEY })
      }
    >
      {isPending ? (
        <View className="gap-10">
          <View className="items-center gap-4 pt-2">
            <Skeleton width={128} height={128} />
            <Skeleton width={192} height={32} />
            <Skeleton width="100%" height={16} />
          </View>
          <View className="h-40 rounded-4xl border border-fg/12" />
          <View className="h-56 rounded-4xl border border-fg/12" />
        </View>
      ) : isError ? (
        <Text className="text-base text-muted">{tabs.common.error}</Text>
      ) : (
        <View className="gap-10">
          <Header data={data} />
          <Animated.View entering={FadeInDown.delay(80).duration(350)}>
            <LinkedBlocks>
              {[
                <Quests key="q" quests={data.quests} onOpen={setQuest} />,
                <Streak
                  key="s"
                  streak={data.streak}
                  week={data.week}
                  today={data.today}
                />,
                <Badges key="b" badges={data.badges} onOpen={setBadge} />,
                <Week key="w" week={data.week} today={data.today} />,
              ]}
            </LinkedBlocks>
          </Animated.View>
        </View>
      )}
      <QuestSheet quest={quest} onClose={() => setQuest(null)} />
      <BadgeSheet badge={badge} onClose={() => setBadge(null)} />
    </Screen>
  );
}

function Header({ data }: { data: Data }) {
  const t = useProgressT();
  const { level } = data;
  return (
    <Animated.View
      entering={FadeInDown.duration(350)}
      className="items-center gap-3"
    >
      <View className="size-32 items-center justify-center">
        {/* Une goutte pâle derrière l'entité. */}
        <View
          className="absolute size-32 bg-accent/8"
          style={{
            borderTopLeftRadius: 74,
            borderTopRightRadius: 54,
            borderBottomRightRadius: 70,
            borderBottomLeftRadius: 58,
          }}
        />
        <Entity size={80} lively>
          <View>
            <View style={{ position: "absolute", left: 1, top: 2 }}>
              <BoltIcon size={36} color="rgba(0,0,0,0.25)" />
            </View>
            <BoltIcon size={36} color="rgba(255,255,255,0.9)" />
          </View>
        </Entity>
      </View>
      <View className="items-center gap-1">
        <Text className="font-semibold text-xs uppercase tracking-[2.4px] text-accent">
          {fmt(t.level, { level: level.level })}
        </Text>
        <Text className="text-center font-display text-3xl tracking-tight text-fg">
          {data.title ?? t.titles.fallback[data.tier]}
        </Text>
      </View>
      <View className="w-full max-w-sm gap-2">
        <LiquidBar ratio={level.ratio} />
        <Text className="text-center text-xs text-muted">
          {level.max
            ? t.maxLevel
            : fmt(t.xpLeft, { xp: level.left, level: level.level + 1 })}
          {data.nextThemeLevel
            ? ` · ${fmt(t.rewards.nextTheme, { level: data.nextThemeLevel })}`
            : ""}
        </Text>
      </View>
    </Animated.View>
  );
}

function Quests({
  quests,
  onOpen,
}: {
  quests: QuestView[];
  onOpen: (quest: QuestView) => void;
}) {
  const t = useProgressT();
  return (
    <HomeBlock
      tone="entity"
      icon={ListIcon}
      title={t.quests.title}
      aside={
        quests.length > 0 ? (
          <Text className="text-sm text-muted">
            {quests.filter((q) => q.state.done).length}/{quests.length}
          </Text>
        ) : null
      }
    >
      {quests.length === 0 ? (
        <Text className="pb-3 pt-3 text-sm text-muted">{t.quests.empty}</Text>
      ) : (
        <View className="gap-1 pb-3 pt-2">
          {quests.map((q) => (
            <QuestRow key={q.id} quest={q} onPress={() => onOpen(q)} />
          ))}
        </View>
      )}
    </HomeBlock>
  );
}

/** Une quête à plat : objectif, récompense, jauge dessous ; réussie, une ligne cochée. */
function QuestRow({
  quest,
  onPress,
}: {
  quest: QuestView;
  onPress: () => void;
}) {
  const t = useProgressT();
  const { state } = quest;
  const reward = (
    <Text className="font-semibold text-xs text-accent">
      {fmt(t.quests.reward, { xp: quest.xp })}
    </Text>
  );
  if (state.done)
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${questTitle(t, quest)} · ${t.quests.done}`}
        onPress={onPress}
        className="-ml-2 flex-row items-center gap-1 active:opacity-70"
      >
        <BlobCheck tone="entity" done />
        <Text
          numberOfLines={1}
          className="flex-1 text-sm text-muted line-through"
        >
          {questGoal(t, quest)}
        </Text>
        {reward}
      </Pressable>
    );
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`gap-2 py-2 active:opacity-70 ${state.failed ? "opacity-55" : ""}`}
    >
      <View className="flex-row items-baseline justify-between gap-3">
        <Text numberOfLines={1} className="flex-1 font-medium text-sm text-fg">
          {questGoal(t, quest)}
        </Text>
        {reward}
      </View>
      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <LiquidBar
            ratio={state.value / Math.max(1, state.target)}
            size="sm"
          />
        </View>
        <Text className="text-xs text-muted">
          {state.failed ? t.quests.failed : `${state.value}/${state.target}`}
        </Text>
      </View>
    </Pressable>
  );
}

/** Contour d'un joker utilisé : un petit blob vide. */
const JOKER_SHAPE = {
  width: 28,
  height: 28,
  borderWidth: 2,
  borderTopLeftRadius: 15,
  borderTopRightRadius: 12,
  borderBottomRightRadius: 15,
  borderBottomLeftRadius: 13,
} as const;

const weekday = (day: string, width: "narrow" | "long") =>
  new Intl.DateTimeFormat(deviceLocale, {
    weekday: width,
    timeZone: "UTC",
  }).format(new Date(`${day}T12:00:00Z`));

/** La série : les 7 derniers jours en perles reliées, et les jokers du mois. */
function Streak({
  streak,
  week,
  today,
}: {
  streak: Data["streak"];
  week: Data["week"];
  today: string;
}) {
  const t = useProgressT();
  const { colors } = useTheme();
  // Jours que la série traverse : un jour vide au milieu a été couvert par un joker.
  const held = new Set<string>();
  let left = streak.current;
  for (const { day, xp } of [...week].reverse()) {
    if (left <= 0) break;
    if (xp > 0) left -= 1;
    if (xp > 0 || day !== today) held.add(day);
  }
  return (
    <HomeBlock
      tone="entity"
      icon={SparkIcon}
      title={t.streak.title}
      aside={
        streak.multiplier > 1 ? (
          <View className="rounded-full bg-accent px-3 py-1">
            <Text className="font-semibold text-xs text-on-accent">
              {fmt(t.streak.multiplier, {
                value: new Intl.NumberFormat(deviceLocale).format(
                  streak.multiplier,
                ),
              })}
            </Text>
          </View>
        ) : null
      }
    >
      <View className="flex-row items-end justify-between gap-4 pb-3 pt-3">
        <View className="flex-1 gap-1">
          <Text className="font-display text-3xl tracking-tight text-fg">
            {fmt(t.streak.days, { count: streak.current })}
          </Text>
          <Text className="text-sm text-soft">
            {streak.todayActive ? t.streak.todayDone : t.streak.todayPending}
          </Text>
        </View>
        <View
          className="flex-row items-center gap-1.5 pb-1"
          accessible
          accessibilityLabel={fmt(t.streak.jokers, {
            count: streak.jokersLeft,
          })}
        >
          {Array.from({ length: streak.jokersPerMonth }, (_, i) =>
            i < streak.jokersLeft ? (
              <BubbleIcon key={i} tone="entity" icon={HeartIcon} size={28} />
            ) : (
              <View
                key={i}
                style={{ ...JOKER_SHAPE, borderColor: `${colors.fg}26` }}
              />
            ),
          )}
        </View>
      </View>
      <WeekThread
        color={colors.accent}
        days={week.map(({ day, xp }) => ({
          key: day,
          letter: weekday(day, "narrow"),
          accessibilityLabel: `${weekday(day, "long")} : ${fmt(t.feedback.gain, { xp })}`,
          state:
            xp > 0 || (day === today && streak.todayActive)
              ? "done"
              : day === today
                ? "next"
                : held.has(day)
                  ? "bridge"
                  : "rest",
          today: day === today,
        }))}
      />
    </HomeBlock>
  );
}

/** Badges : obtenus d'abord, puis les plus avancés ; les 3 suivants, le reste en dépliant. */
function Badges({
  badges,
  onOpen,
}: {
  badges: BadgeView[];
  onOpen: (badge: BadgeView) => void;
}) {
  const t = useProgressT();
  const [all, setAll] = useState(false);
  const earned = badges.filter((b) => b.earned).length;
  const sorted = [...badges].sort(
    (a, b) =>
      Number(b.earned) - Number(a.earned) ||
      b.value / Math.max(1, b.target) - a.value / Math.max(1, a.target),
  );
  const shown = all ? sorted : sorted.slice(0, earned + 3);
  return (
    <HomeBlock
      tone="entity"
      icon={StarIcon}
      title={t.badges.title}
      aside={
        <Text className="text-sm text-muted">
          {fmt(t.badges.count, { count: earned, total: badges.length })}
        </Text>
      }
    >
      <Animated.View
        layout={LinearTransition}
        className="flex-row flex-wrap gap-y-4 pb-1 pt-3"
      >
        {shown.map((b) => (
          <Pressable
            key={b.key}
            accessibilityRole="button"
            onPress={() => onOpen(b)}
            className="w-1/4 items-center gap-1.5 active:opacity-70"
          >
            <BadgeDrop badge={b} />
            <Text
              numberOfLines={2}
              className={`text-center font-medium text-[11px] leading-tight ${b.earned ? "text-fg" : "text-muted"}`}
            >
              {t.badges.items[b.key].name}
            </Text>
          </Pressable>
        ))}
      </Animated.View>
      {sorted.length > earned + 3 ? (
        <Pressable
          onPress={() => setAll((v) => !v)}
          hitSlop={8}
          className="self-start py-2"
        >
          <Text className="font-medium text-sm text-muted">
            {all ? t.badges.less : t.badges.all}
          </Text>
        </Pressable>
      ) : null}
    </HomeBlock>
  );
}

/** Les 7 derniers jours : une colonne de liquide par jour, le total en face. */
function Week({
  week,
  today,
}: {
  week: { day: string; xp: number }[];
  today: string;
}) {
  const t = useProgressT();
  const { colors } = useTheme();
  const total = week.reduce((sum, d) => sum + d.xp, 0);
  const max = Math.max(1, ...week.map((d) => d.xp));
  return (
    <HomeBlock
      tone="entity"
      icon={HistoryIcon}
      title={t.history.title}
      aside={
        total > 0 ? (
          <Text className="font-semibold text-sm text-accent">
            {fmt(t.feedback.gain, { xp: total })}
          </Text>
        ) : null
      }
    >
      {total === 0 ? (
        <Text className="pb-2 pt-3 text-sm text-muted">{t.history.empty}</Text>
      ) : (
        <View className="h-32 flex-row items-end gap-2 pb-2 pt-4">
          {week.map(({ day, xp }) => (
            <View key={day} className="h-full flex-1 items-center gap-1.5">
              <View className="w-full flex-1 justify-end overflow-hidden rounded-full bg-fg/6">
                <View
                  className="w-full rounded-full"
                  style={{
                    height: `${Math.round((xp / max) * 100)}%`,
                    backgroundColor: colors.accent,
                  }}
                />
              </View>
              <Text
                className={`text-[11px] uppercase ${day === today ? "font-semibold text-fg" : "text-muted"}`}
              >
                {weekday(day, "narrow")}
              </Text>
            </View>
          ))}
        </View>
      )}
    </HomeBlock>
  );
}

function QuestSheet({
  quest,
  onClose,
}: {
  quest: QuestView | null;
  onClose: () => void;
}) {
  const t = useProgressT();
  const { colors } = useTheme();
  const detail = useQuestDetail(quest?.id ?? null);
  const day = (d: string) =>
    new Intl.DateTimeFormat(deviceLocale, {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    }).format(new Date(`${d}T12:00:00Z`));
  return (
    <GlassSheet open={quest !== null} onClose={onClose}>
      {quest ? (
        <View className="gap-4 p-6">
          <View className="gap-1">
            <Text className="font-display text-2xl text-fg">
              {questTitle(t, quest)}
            </Text>
            <Text className="text-base text-soft">{questGoal(t, quest)}</Text>
          </View>
          <View className="flex-row items-center gap-3">
            <View className="flex-1">
              <LiquidBar
                ratio={quest.state.value / Math.max(1, quest.state.target)}
                color={colors.accent}
              />
            </View>
            <Text className="text-sm font-semibold text-accent">
              {quest.state.done
                ? `${t.quests.done} · ${fmt(t.quests.reward, { xp: quest.xp })}`
                : quest.state.failed
                  ? t.quests.failed
                  : `${quest.state.value}/${quest.state.target} · ${fmt(t.quests.reward, { xp: quest.xp })}`}
            </Text>
          </View>
          <Text className="text-sm text-muted">
            {t.quests.howItCounts[quest.metric]}
          </Text>
          {quest.metric !== "NO_SPEND_WEEKEND" ? (
            <View className="gap-2">
              <Text className="text-sm font-semibold text-fg">
                {t.quests.detail.counted}
              </Text>
              {detail.isPending ? (
                <Skeleton width="70%" />
              ) : !detail.data || detail.data.counted.length === 0 ? (
                <Text className="text-sm text-muted">
                  {t.quests.detail.nothingYet}
                </Text>
              ) : (
                detail.data.counted.slice(0, 8).map((item, i) => (
                  <View
                    key={`${item.day}-${i}`}
                    className="flex-row items-center gap-3"
                  >
                    <Text numberOfLines={1} className="flex-1 text-sm text-fg">
                      {item.label ??
                        (item.source
                          ? (t.history.sources as Record<string, string>)[
                              item.source
                            ]
                          : day(item.day))}
                    </Text>
                    <Text className="text-xs text-muted">{day(item.day)}</Text>
                  </View>
                ))
              )}
            </View>
          ) : null}
        </View>
      ) : null}
    </GlassSheet>
  );
}

function BadgeSheet({
  badge,
  onClose,
}: {
  badge: BadgeView | null;
  onClose: () => void;
}) {
  const t = useProgressT();
  const { colors } = useTheme();
  return (
    <GlassSheet open={badge !== null} onClose={onClose}>
      {badge ? (
        <View className="items-center gap-4 p-6">
          <BadgeDrop badge={badge} size={96} />
          <View className="items-center gap-1">
            <Text className="font-display text-2xl text-fg">
              {t.badges.items[badge.key].name}
            </Text>
            <Text className="text-center text-base text-soft">
              {t.badges.items[badge.key].desc}
            </Text>
          </View>
          {badge.earned ? (
            <Text className="text-sm font-medium text-accent">
              {badge.unlockedAt
                ? fmt(t.badges.earnedOn, {
                    date: new Intl.DateTimeFormat(deviceLocale, {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    }).format(new Date(badge.unlockedAt)),
                  })
                : t.quests.done}
            </Text>
          ) : (
            <View className="w-full gap-2">
              <LiquidBar
                ratio={badge.value / Math.max(1, badge.target)}
                color={colors.accent}
              />
              <Text className="text-center text-xs text-muted">
                {fmt(t.badges.progress, {
                  value: badge.value,
                  target: badge.target,
                })}
              </Text>
            </View>
          )}
        </View>
      ) : null}
    </GlassSheet>
  );
}
