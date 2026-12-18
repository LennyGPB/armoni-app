import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useProgressT } from "@/i18n/progress-messages";
import { LiquidBar, LiquidCircle } from "@/progress/liquid";
import { fmt, questGoal, useProgress } from "@/progress/model";
import { useTheme } from "@/theme/theme";
import { ArrowRightIcon } from "@/ui/icons";
import { Skeleton } from "@/ui/skeleton";

const CARD =
  "flex-row items-center gap-4 rounded-4xl border border-fg/12 py-3.5 pl-3.5 pr-5";

/**
 * Rappel de progression (comme le web) : le niveau dans un rond liquide, le titre et la quête
 * la plus avancée en une jauge. Mène à l'onglet Progression.
 */
export function HomeProgress() {
  const t = useProgressT();
  const { colors } = useTheme();
  const { data, isPending } = useProgress();
  if (isPending)
    return (
      <View className={CARD}>
        <Skeleton width={56} height={56} />
        <View className="flex-1 gap-2">
          <Skeleton width="40%" height={16} />
          <Skeleton width="60%" height={12} />
          <Skeleton width="100%" height={8} />
        </View>
      </View>
    );
  if (!data) return null;
  const { level } = data;
  // La quête la plus proche du but (pas encore réussie).
  const quest =
    [...data.quests]
      .filter((q) => !q.state.done && !q.state.failed)
      .sort(
        (a, b) =>
          b.state.value / b.state.target - a.state.value / a.state.target,
      )[0] ?? null;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={t.home.open}
      onPress={() => router.push("/progress")}
      className={`${CARD} active:opacity-80`}
    >
      <LiquidCircle ratio={level.ratio} size={56} value={String(level.level)} />
      <View className="min-w-0 flex-1 gap-1.5">
        <Text
          className="font-display text-base tracking-tight text-fg"
          numberOfLines={1}
        >
          {data.title ?? t.titles.fallback[data.tier]}
        </Text>
        {quest ? (
          <>
            <View className="flex-row items-baseline justify-between gap-3">
              <Text className="flex-1 text-xs text-soft" numberOfLines={1}>
                {questGoal(t, quest)}
              </Text>
              <Text className="font-semibold text-xs text-accent">
                {fmt(t.quests.reward, { xp: quest.xp })}
              </Text>
            </View>
            <LiquidBar
              ratio={quest.state.value / Math.max(1, quest.state.target)}
              size="sm"
            />
          </>
        ) : (
          <Text className="text-xs text-soft" numberOfLines={1}>
            {level.max
              ? t.maxLevel
              : fmt(t.xpLeft, { xp: level.left, level: level.level + 1 })}
          </Text>
        )}
      </View>
      <ArrowRightIcon size={16} color={colors.muted} />
    </Pressable>
  );
}
