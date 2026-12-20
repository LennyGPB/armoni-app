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

import { HomeBlock, LinkedBlocks, useToneColor } from "@/home/blob";
import { deviceLocale, useT } from "@/i18n";
import { useProgressT } from "@/i18n/progress-messages";
import { SparkIcon, StarIcon } from "@/progress/icons";
import { LiquidTube, TonePill } from "@/modules/routines/liquid-parts";
import { LevelLogo } from "@/progress/level-logo";
import { BadgeDrop, Beads } from "@/progress/liquid";
import {
  badgeTone,
  fmt,
  PROGRESS_KEY,
  QUEST_LOOK,
  questGoal,
  questTitle,
  useProgress,
  useQuestDetail,
  type BadgeView,
  type QuestView,
} from "@/progress/model";
import { useTheme } from "@/theme/theme";
import { GlassSheet } from "@/ui/glass-sheet";
import { CheckIcon, ChevronDownIcon, ListIcon } from "@/ui/icons";
import { Screen } from "@/ui/screen";
import { Skeleton } from "@/ui/skeleton";
import { ThreadList } from "@/ui/thread-list";

type Data = NonNullable<ReturnType<typeof useProgress>["data"]>;

/** Progression : le niveau qui se remplit, puis quêtes, série et badges reliés. */
export default function ProgressTab() {
  const tabs = useT();
  const client = useQueryClient();
  const { data, isPending, isRefetching } = useProgress();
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
            <Skeleton width={196} height={196} />
            <Skeleton width={192} height={32} />
          </View>
          <View className="h-40 rounded-4xl border border-fg/12" />
          <View className="h-56 rounded-4xl border border-fg/12" />
        </View>
      ) : !data ? (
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
      className="items-center gap-5"
    >
      <LevelLogo
        ratio={level.max ? 1 : level.ratio}
        label={fmt(t.level, { level: level.level })}
      />
      <View className="items-center gap-1.5">
        <Text className="text-center font-semibold text-sm text-muted">
          {fmt(t.level, { level: level.level })}
        </Text>
        <Text className="text-center font-display text-[32px] leading-10 tracking-tight text-fg">
          {data.title ?? t.titles.fallback[data.tier]}
        </Text>
        <Text className="text-center font-semibold text-sm text-accent">
          {level.max
            ? t.maxLevel
            : fmt(t.xpLeft, { xp: level.left, level: level.level + 1 })}
        </Text>
        {data.nextThemeLevel ? (
          <Text className="text-center text-sm text-muted">
            {fmt(t.rewards.nextTheme, { level: data.nextThemeLevel })}
          </Text>
        ) : null}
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
          {/* Ce qui reste à faire en haut. */}
          {[
            ...quests.filter((q) => !q.state.done && !q.state.failed),
            ...quests.filter((q) => q.state.done || q.state.failed),
          ].map((q) => (
            <QuestRow key={q.id} quest={q} onPress={() => onOpen(q)} />
          ))}
        </View>
      )}
    </HomeBlock>
  );
}

/** Une quête : la bulle de son module, et une perle par pas ; les pas faits se relient. */
function QuestRow({
  quest,
  onPress,
}: {
  quest: QuestView;
  onPress: () => void;
}) {
  const t = useProgressT();
  const { state } = quest;
  const { tone, icon } = QUEST_LOOK[quest.metric];
  const color = useToneColor(tone);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${questTitle(t, quest)} · ${
        state.done
          ? t.quests.done
          : state.failed
            ? t.quests.failed
            : `${state.value}/${state.target}`
      }`}
      onPress={onPress}
      className={`flex-row items-center gap-3.5 py-2.5 active:opacity-60 ${state.failed ? "opacity-50" : ""}`}
    >
      <BubbleIcon tone={tone} icon={state.done ? CheckIcon : icon} size={44} />
      <View className="flex-1 gap-2">
        <View className="flex-row items-center justify-between gap-3">
          <Text
            numberOfLines={2}
            className={`flex-1 font-medium text-base leading-snug ${state.done ? "text-muted line-through" : "text-fg"}`}
          >
            {questGoal(t, quest)}
          </Text>
          <TonePill
            label={fmt(t.quests.reward, { xp: quest.xp })}
            color={color}
          />
        </View>
        {state.failed ? (
          <Text className="text-sm text-muted">{t.quests.failed}</Text>
        ) : state.done ? null : (
          <Beads
            value={state.value}
            target={state.target}
            color={color}
            label={questGoal(t, quest)}
          />
        )}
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

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** La série : les 7 derniers jours en perles reliées (touche un jour : son XP), et les jokers. */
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
  /** Jour touché. */
  const [picked, setPicked] = useState<string | null>(null);
  const shown = week.find((d) => d.day === picked);
  const total = week.reduce((sum, d) => sum + d.xp, 0);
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
        ) : total > 0 ? (
          <TonePill
            label={fmt(t.feedback.gain, { xp: total })}
            color={colors.accent}
          />
        ) : null
      }
    >
      <View className="pb-3 pt-3">
        <View className="gap-1">
          <Text className="font-display text-3xl tracking-tight text-fg">
            {fmt(t.streak.days, { count: streak.current })}
          </Text>
          <Text className="text-sm text-soft">
            {shown
              ? `${capital(weekday(shown.day, "long"))} : ${fmt(t.feedback.gain, { xp: shown.xp })}`
              : streak.todayActive
                ? t.streak.todayDone
                : t.streak.todayPending}
          </Text>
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
          today: picked ? day === picked : day === today,
        }))}
        onPress={(day) => setPicked(picked === day ? null : day)}
      />
      <View className="mt-2 flex-row items-center gap-2 border-t border-fg/8 pb-1 pt-3">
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
        <Text className="ml-1 text-sm text-muted">
          {fmt(t.streak.jokers, { count: streak.jokersLeft })}
        </Text>
      </View>
    </HomeBlock>
  );
}

/** Badges : ceux obtenus, le prochain en grand, et tout le reste en dépliant. */
function Badges({
  badges,
  onOpen,
}: {
  badges: BadgeView[];
  onOpen: (badge: BadgeView) => void;
}) {
  const t = useProgressT();
  const { colors } = useTheme();
  const [all, setAll] = useState(false);
  const earned = badges.filter((b) => b.earned);
  const locked = badges
    .filter((b) => !b.earned)
    .sort(
      (a, b) =>
        b.value / Math.max(1, b.target) - a.value / Math.max(1, a.target),
    );
  const next = locked.at(0);
  const shown = all ? [...earned, ...locked.slice(1)] : earned;
  return (
    <HomeBlock
      tone="entity"
      icon={StarIcon}
      title={t.badges.title}
      aside={
        <TonePill
          label={`${earned.length}/${badges.length}`}
          color={colors.accent}
        />
      }
    >
      {next ? <NextBadge badge={next} onPress={() => onOpen(next)} /> : null}
      {shown.length > 0 ? (
        <Animated.View
          layout={LinearTransition}
          className="flex-row flex-wrap gap-y-4 pb-2 pt-2"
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
                className={`text-center font-medium text-xs leading-tight ${b.earned ? "text-fg" : "text-muted"}`}
              >
                {t.badges.items[b.key].name}
              </Text>
            </Pressable>
          ))}
        </Animated.View>
      ) : null}
      {locked.length > 1 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: all }}
          onPress={() => setAll((v) => !v)}
          hitSlop={8}
          className="flex-row items-center gap-1.5 self-center py-3 active:opacity-60"
        >
          <Text className="font-semibold text-sm text-accent">
            {all ? t.badges.less : t.badges.all}
          </Text>
          <View style={{ transform: [{ rotate: all ? "180deg" : "0deg" }] }}>
            <ChevronDownIcon size={14} color={colors.accent} />
          </View>
        </Pressable>
      ) : null}
    </HomeBlock>
  );
}

/** Le badge le plus proche : ce qu'il demande, et où on en est. */
function NextBadge({
  badge,
  onPress,
}: {
  badge: BadgeView;
  onPress: () => void;
}) {
  const t = useProgressT();
  const color = useToneColor(badgeTone(badge.tone));
  const { name, desc } = t.badges.items[badge.key];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-row items-center gap-4 py-3 active:opacity-60"
    >
      <BadgeDrop badge={badge} size={84} />
      <View className="flex-1 gap-1">
        <Text className="font-display text-xl tracking-tight text-fg">
          {name}
        </Text>
        <Text className="text-sm text-soft">{desc}</Text>
        <Text className="font-semibold text-sm" style={{ color }}>
          {fmt(t.badges.progress, { value: badge.value, target: badge.target })}
        </Text>
      </View>
    </Pressable>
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
  const color = useToneColor(quest ? QUEST_LOOK[quest.metric].tone : "entity");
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
        <View className="gap-5 pb-2">
          <View className="gap-1">
            <Text className="font-display text-2xl text-fg">
              {questTitle(t, quest)}
            </Text>
            <Text className="text-base text-soft">{questGoal(t, quest)}</Text>
          </View>
          <View className="flex-row items-center justify-between gap-3">
            <Beads
              value={quest.state.value}
              target={quest.state.target}
              color={color}
              label={questGoal(t, quest)}
            />
            <TonePill
              color={color}
              label={
                quest.state.done
                  ? `${t.quests.done} · ${fmt(t.quests.reward, { xp: quest.xp })}`
                  : quest.state.failed
                    ? t.quests.failed
                    : fmt(t.quests.reward, { xp: quest.xp })
              }
            />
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
                <ThreadList
                  color={color}
                  items={detail.data.counted.slice(0, 6).map((item, i) => ({
                    key: `${item.day}-${i}`,
                    content: (
                      <View className="flex-row items-baseline gap-3">
                        <Text
                          numberOfLines={1}
                          className="flex-1 text-base text-fg"
                        >
                          {item.label ??
                            (item.source
                              ? (t.history.sources as Record<string, string>)[
                                  item.source
                                ]
                              : day(item.day))}
                        </Text>
                        <Text className="text-xs text-muted">
                          {day(item.day)}
                        </Text>
                      </View>
                    ),
                  }))}
                />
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
  const color = useToneColor(badge ? badgeTone(badge.tone) : "entity");
  return (
    <GlassSheet open={badge !== null} onClose={onClose}>
      {badge ? (
        <View className="items-center gap-4 pb-2">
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
            <Text className="text-sm font-medium" style={{ color }}>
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
            <View className="w-full gap-4 pt-2">
              <LiquidTube
                percent={(badge.value / Math.max(1, badge.target)) * 100}
                color={color}
                label={t.badges.items[badge.key].name}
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
