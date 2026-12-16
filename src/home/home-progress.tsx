import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useProgressT } from "@/i18n/progress-messages";
import { fmt, useProgress } from "@/progress/model";
import { useTheme } from "@/theme/theme";
import { ArrowRightIcon } from "@/ui/icons";
import { Skeleton } from "@/ui/skeleton";

/** Rappel de progression (comme sur le web) : niveau, titre, jauge ; mène à l'onglet Progression. */
export function HomeProgress() {
  const t = useProgressT();
  const { colors } = useTheme();
  const { data, isPending } = useProgress();
  if (isPending) return <Skeleton width="100%" height={76} />;
  if (!data) return null;
  const { level } = data;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.home.open}
      onPress={() => router.push("/progress")}
      className="flex-row items-center gap-4 rounded-4xl border border-fg/12 px-5 py-4 active:opacity-80"
    >
      <View className="size-12 items-center justify-center rounded-full bg-accent/12">
        <Text className="font-display text-lg text-accent">{level.level}</Text>
      </View>
      <View className="flex-1 gap-1.5">
        <Text className="font-display text-base text-fg" numberOfLines={1}>
          {data.title ?? t.titles.fallback[data.tier]}
        </Text>
        <View className="h-1.5 overflow-hidden rounded-full bg-fg/8">
          <View
            className="h-full rounded-full"
            style={{
              width: `${Math.max(3, Math.round(Math.min(1, level.ratio) * 100))}%`,
              backgroundColor: colors.accent,
            }}
          />
        </View>
        <Text className="text-xs text-muted" numberOfLines={1}>
          {level.max
            ? t.maxLevel
            : fmt(t.xpLeft, { xp: level.left, level: level.level + 1 })}
        </Text>
      </View>
      <ArrowRightIcon size={16} color={colors.muted} />
    </Pressable>
  );
}
