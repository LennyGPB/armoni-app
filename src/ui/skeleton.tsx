import { View, type DimensionValue } from "react-native";
import { useAnimatedStyle } from "react-native-reanimated";

import { calm, MotionView, swing, useClock } from "./motion";

/**
 * Skeleton : formes grises qui respirent doucement à la place du contenu qui charge.
 * Tous battent ensemble, sur l'horloge de l'écran.
 */
export function Skeleton({
  width = "100%",
  height = 16,
  radius = 12,
  className,
}: {
  width?: DimensionValue;
  height?: DimensionValue;
  radius?: number;
  className?: string;
}) {
  const clock = useClock();
  const style = useAnimatedStyle(() => ({
    opacity: 0.5 + 0.5 * swing(calm(clock.get()), 900),
  }));
  return (
    <MotionView
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width, height }, style]}
    >
      <View
        className={`bg-fg/8 ${className ?? ""}`}
        style={{ flex: 1, borderRadius: radius }}
      />
    </MotionView>
  );
}

/** Carte squelette au contour fin, comme les blocs de l'app. */
export function SkeletonCard({ lines = 2 }: { lines?: number }) {
  return (
    <View className="gap-3 rounded-4xl border border-fg/12 p-5">
      <View className="flex-row items-center gap-3">
        <Skeleton width={36} height={36} radius={18} />
        <Skeleton width="40%" height={14} />
      </View>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton
          key={i}
          width={i === lines - 1 ? "60%" : "100%"}
          height={14}
        />
      ))}
    </View>
  );
}
