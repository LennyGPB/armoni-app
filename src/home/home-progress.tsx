import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useProgressT } from "@/i18n/progress-messages";
import { TonePill } from "@/modules/routines/liquid-parts";
import { LevelLogo } from "@/progress/level-logo";
import { Beads } from "@/progress/liquid";
import { fmt, QUEST_LOOK, questGoal, useProgress } from "@/progress/model";
import { useTheme } from "@/theme/theme";
import { ArrowRightIcon } from "@/ui/icons";
import { Skeleton } from "@/ui/skeleton";

const CARD =
  "flex-row items-center gap-4 rounded-4xl border border-fg/12 py-3.5 pl-3.5 pr-5";

/**
 * Rappel de progression : le logo qui se remplit d'XP (comme l'onglet), le titre, et la quête
 * la plus avancée en perles, à la couleur de son module. Mène à l'onglet Progression.
 */
export function HomeProgress() {
  const t = useProgressT();
  const { colors } = useTheme();
  const { data, isPending } = useProgress();
  if (isPending)
    return (
      <View className={CARD}>
        <Skeleton width={64} height={64} />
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
  const look = quest ? QUEST_LOOK[quest.metric] : null;
  const questColor =
    look && look.tone !== "entity" ? colors[look.tone] : colors.accent;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={t.home.open}
      onPress={() => router.push("/progress")}
      className={`${CARD} active:opacity-80`}
    >
      <LevelLogo
        size={64}
        ratio={level.max ? 1 : level.ratio}
        label={fmt(t.level, { level: level.level })}
      />
      <View className="min-w-0 flex-1 gap-1.5">
        <View className="flex-row items-baseline gap-2">
          <Text
            className="shrink font-display text-base tracking-tight text-fg"
            numberOfLines={1}
          >
            {data.title ?? t.titles.fallback[data.tier]}
          </Text>
          <Text className="text-xs text-muted">
            {fmt(t.level, { level: level.level })}
          </Text>
        </View>
        {quest ? (
          <>
            <Text className="text-xs text-soft" numberOfLines={1}>
              {questGoal(t, quest)}
            </Text>
            <View className="flex-row items-center justify-between gap-3">
              <Beads
                value={quest.state.value}
                target={quest.state.target}
                color={questColor}
                label={questGoal(t, quest)}
              />
              <TonePill
                color={questColor}
                label={fmt(t.quests.reward, { xp: quest.xp })}
              />
            </View>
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
