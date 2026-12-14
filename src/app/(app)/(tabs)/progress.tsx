import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  FadeInDown,
  LinearTransition,
} from "react-native-reanimated";

import { deviceLocale, useT } from "@/i18n";
import { useProgressT } from "@/i18n/progress-messages";
import {
  BADGE_ICONS,
  badgeTone,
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
import { BubbleIcon } from "@/ui/bubble-icon";
import { Entity } from "@/ui/entity";
import { GlassSheet } from "@/ui/glass-sheet";
import { BoltIcon, ChartIcon, CheckIcon, ListIcon, SunIcon } from "@/ui/icons";
import { Screen } from "@/ui/screen";
import { Skeleton, SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

/** Progression : niveau et titre, quêtes de la semaine, série, badges, XP des 7 jours. */
export default function ProgressTab() {
  const tabs = useT();
  const t = useProgressT();
  const client = useQueryClient();
  const { data, isPending, isError, isRefetching } = useProgress();
  const [quest, setQuest] = useState<QuestView | null>(null);
  const [badge, setBadge] = useState<BadgeView | null>(null);
  const [allBadges, setAllBadges] = useState(false);

  return (
    <Screen
      title={tabs.tabs.progress}
      refreshing={isRefetching}
      onRefresh={() =>
        void client.invalidateQueries({ queryKey: PROGRESS_KEY })
      }
    >
      {isPending ? (
        <>
          <View className="items-center gap-3 pt-2">
            <Skeleton width={96} height={96} />
            <Skeleton width="50%" height={28} />
            <Skeleton width="80%" height={12} />
          </View>
          <SkeletonCard lines={3} />
        </>
      ) : isError ? (
        <Text className="text-base text-muted">{tabs.common.error}</Text>
      ) : (
        <>
          <Header data={data} />
          <Animated.View
            entering={FadeInDown.delay(80).duration(350)}
            className="gap-4"
          >
            <ToneBlock
              tone="entity"
              icon={ListIcon}
              title={t.quests.title}
              aside={
                data.quests.length > 0 ? (
                  <Text className="text-sm text-muted">
                    {data.quests.filter((q) => q.state.done).length}/
                    {data.quests.length}
                  </Text>
                ) : null
              }
            >
              {data.quests.length === 0 ? (
                <Text className="text-sm text-muted">{t.quests.empty}</Text>
              ) : (
                <View className="gap-1">
                  {data.quests.map((q) => (
                    <QuestRow
                      key={q.id}
                      quest={q}
                      onPress={() => setQuest(q)}
                    />
                  ))}
                </View>
              )}
            </ToneBlock>

            <Streak streak={data.streak} />

            <ToneBlock
              tone="entity"
              icon={SunIcon}
              title={t.badges.title}
              aside={
                <Text className="text-sm text-muted">
                  {fmt(t.badges.count, {
                    count: data.badges.filter((b) => b.earned).length,
                    total: data.badges.length,
                  })}
                </Text>
              }
            >
              <Animated.View
                layout={LinearTransition}
                className="flex-row flex-wrap gap-y-4"
              >
                {(allBadges
                  ? data.badges
                  : data.badges.slice(
                      0,
                      data.badges.filter((b) => b.earned).length + 3,
                    )
                ).map((b) => (
                  <BadgeCell
                    key={b.key}
                    badge={b}
                    onPress={() => setBadge(b)}
                  />
                ))}
              </Animated.View>
              <Pressable
                onPress={() => setAllBadges((v) => !v)}
                className="self-start pt-3"
              >
                <Text className="text-sm font-semibold text-accent">
                  {allBadges ? t.badges.less : t.badges.all}
                </Text>
              </Pressable>
            </ToneBlock>

            <Week week={data.week} today={data.today} />
          </Animated.View>
        </>
      )}
      <QuestSheet quest={quest} onClose={() => setQuest(null)} />
      <BadgeSheet badge={badge} onClose={() => setBadge(null)} />
    </Screen>
  );
}

function Header({
  data,
}: {
  data: NonNullable<ReturnType<typeof useProgress>["data"]>;
}) {
  const t = useProgressT();
  const { colors } = useTheme();
  const { level } = data;
  return (
    <Animated.View
      entering={FadeInDown.duration(350)}
      className="items-center gap-3 pt-2"
    >
      <Entity size="lg" lively>
        <BoltIcon size={36} color="rgba(255,255,255,0.9)" />
      </Entity>
      <View className="items-center gap-1">
        <Text className="text-xs font-semibold uppercase tracking-widest text-accent">
          {fmt(t.level, { level: level.level })}
        </Text>
        <Text className="text-center font-display text-3xl text-fg">
          {data.title ?? t.titles.fallback[data.tier]}
        </Text>
      </View>
      <View className="w-full gap-2">
        <Bar ratio={level.ratio} color={colors.accent} />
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

function Bar({
  ratio,
  color,
  height = 10,
}: {
  ratio: number;
  color: string;
  height?: number;
}) {
  return (
    <View
      className="w-full overflow-hidden rounded-full bg-fg/8"
      style={{ height }}
    >
      <Animated.View
        layout={LinearTransition.duration(500)}
        className="h-full rounded-full"
        style={{
          width: `${Math.round(Math.min(1, ratio) * 100)}%`,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

function QuestRow({
  quest,
  onPress,
}: {
  quest: QuestView;
  onPress: () => void;
}) {
  const t = useProgressT();
  const { colors } = useTheme();
  const { state } = quest;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`gap-2 py-2 active:opacity-70 ${state.failed ? "opacity-55" : ""}`}
    >
      <View className="flex-row items-center gap-3">
        {state.done ? (
          <CheckIcon size={16} color={colors.accent} strokeWidth={3} />
        ) : null}
        <Text
          numberOfLines={1}
          className={`flex-1 text-sm font-medium ${state.done ? "text-muted line-through" : "text-fg"}`}
        >
          {questGoal(t, quest)}
        </Text>
        <Text className="text-xs font-semibold text-accent">
          {fmt(t.quests.reward, { xp: quest.xp })}
        </Text>
      </View>
      {state.done ? null : (
        <View className="flex-row items-center gap-3">
          <View className="flex-1">
            <Bar
              ratio={state.value / Math.max(1, state.target)}
              color={colors.accent}
              height={6}
            />
          </View>
          <Text className="text-xs text-muted">
            {state.failed ? t.quests.failed : `${state.value}/${state.target}`}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

function Streak({
  streak,
}: {
  streak: NonNullable<ReturnType<typeof useProgress>["data"]>["streak"];
}) {
  const t = useProgressT();
  const { colors } = useTheme();
  return (
    <ToneBlock
      tone="entity"
      icon={BoltIcon}
      title={t.streak.title}
      aside={
        streak.multiplier > 1 ? (
          <View className="rounded-full bg-accent px-3 py-1">
            <Text className="text-xs font-semibold text-on-accent">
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
      <View className="flex-row items-end justify-between gap-4">
        <View className="flex-1 gap-1">
          <Text className="font-display text-3xl text-fg">
            {fmt(t.streak.days, { count: streak.current })}
          </Text>
          <Text className="text-sm text-soft">
            {streak.todayActive ? t.streak.todayDone : t.streak.todayPending}
          </Text>
        </View>
        <View
          className="flex-row gap-1.5 pb-1"
          accessible
          accessibilityLabel={fmt(t.streak.jokers, {
            count: streak.jokersLeft,
          })}
        >
          {Array.from({ length: streak.jokersPerMonth }, (_, i) =>
            i < streak.jokersLeft ? (
              <Entity key={i} size={16} />
            ) : (
              <View
                key={i}
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: colors.fg + "26",
                }}
              />
            ),
          )}
        </View>
      </View>
    </ToneBlock>
  );
}

function BadgeCell({
  badge,
  onPress,
}: {
  badge: BadgeView;
  onPress: () => void;
}) {
  const t = useProgressT();
  const Icon = BADGE_ICONS[badge.icon];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="w-1/4 items-center gap-1.5 active:opacity-70"
    >
      <View style={{ opacity: badge.earned ? 1 : 0.3 }}>
        <BubbleIcon tone={badgeTone(badge.tone)} icon={Icon} size={48} />
      </View>
      <Text
        numberOfLines={2}
        className={`text-center text-[11px] font-medium leading-tight ${badge.earned ? "text-fg" : "text-muted"}`}
      >
        {t.badges.items[badge.key].name}
      </Text>
    </Pressable>
  );
}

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
  const narrow = (day: string) =>
    new Intl.DateTimeFormat(deviceLocale, {
      weekday: "narrow",
      timeZone: "UTC",
    }).format(new Date(`${day}T12:00:00Z`));
  return (
    <ToneBlock
      tone="entity"
      icon={ChartIcon}
      title={t.history.title}
      aside={
        total > 0 ? (
          <Text className="text-sm font-semibold text-accent">
            {fmt(t.feedback.gain, { xp: total })}
          </Text>
        ) : null
      }
    >
      {total === 0 ? (
        <Text className="text-sm text-muted">{t.history.empty}</Text>
      ) : (
        <View className="h-28 flex-row items-end gap-2">
          {week.map(({ day, xp }) => (
            <View key={day} className="h-full flex-1 items-center gap-1.5">
              <View className="w-full flex-1 justify-end overflow-hidden rounded-full bg-fg/5">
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
                {narrow(day)}
              </Text>
            </View>
          ))}
        </View>
      )}
    </ToneBlock>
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
              <Bar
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
          <View style={{ opacity: badge.earned ? 1 : 0.35 }}>
            <BubbleIcon
              tone={badgeTone(badge.tone)}
              icon={BADGE_ICONS[badge.icon]}
              size={80}
            />
          </View>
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
              <Bar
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
