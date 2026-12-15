import { useEffect } from "react";
import { View, type DimensionValue } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

/**
 * Skeleton : formes grises qui respirent doucement à la place du contenu qui charge.
 * Une seule animation partagée par bloc, sur le thread UI.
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
  const pulse = useSharedValue(0.5);
  useEffect(() => {
    pulse.set(
      withRepeat(
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }),
        -1,
        true,
      ),
    );
  }, [pulse]);
  // Taille dans le style animé : la vue animée garde la place du contenu, ligne ou colonne.
  const style = useAnimatedStyle(() => ({
    opacity: pulse.get(),
    width,
    height,
  }));
  return (
    // Opacité animée sur une vue seule (Android perd sinon classes et taille).
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={style}
    >
      <View
        className={`bg-fg/8 ${className ?? ""}`}
        style={{ flex: 1, borderRadius: radius }}
      />
    </Animated.View>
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
